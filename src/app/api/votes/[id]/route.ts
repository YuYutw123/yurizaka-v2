import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { areBooksVotable, castBallot, getVoteCampaign } from "@/lib/repositories/voteRepository";
import { MAX_NOTE_LENGTH, isUuid, normalizeNote } from "@/lib/voteConfig";
import type { VoteSelection } from "@/types/vote";
import { apiErrors as apiStr, votes as voteStr } from "@/lib/strings";

const fail = (message: string, status: number) => NextResponse.json({ message }, { status });

/** 解析送出的選票項目；格式不對回傳 null。同一本書重複時只留第一筆 */
function parseSelections(body: unknown): VoteSelection[] | null {
    const raw = (body as { items?: unknown } | null)?.items;
    if (!Array.isArray(raw) || raw.length === 0) return null;

    const selections = new Map<string, VoteSelection>();
    for (const entry of raw as { bookId?: unknown; note?: unknown }[]) {
        if (!entry || typeof entry !== "object" || !isUuid(entry.bookId)) return null;
        if (entry.note != null && typeof entry.note !== "string") return null;
        const bookId = entry.bookId.toLowerCase();
        if (!selections.has(bookId)) selections.set(bookId, { bookId, note: normalizeNote(entry.note) });
    }
    return [...selections.values()];
}

// POST /api/votes/[id] — 投出選票 { items: { bookId, note? }[] }（需登入，每人每個活動一次，不可修改）
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
    let user: Awaited<ReturnType<typeof requireAuth>>;
    try {
        user = await requireAuth();
    } catch {
        return fail(apiStr.unauthorized, 401);
    }
    if (!user?.id) return fail(apiStr.unauthorized, 401);
    if (user.is_suspended) return fail(apiStr.accountSuspended, 403);

    try {
        const { id } = await params;
        // 不公開的活動只有管理員查得到、也只有管理員可以投；其他人一律當作不存在
        const isAdmin = user.role === "admin";
        const campaign = await getVoteCampaign(id, new Date(), isAdmin);
        if (!campaign) return fail(voteStr.api.notFound, 404);
        if (campaign.status === "upcoming") return fail(voteStr.api.notStarted, 409);
        if (campaign.status === "ended") return fail(voteStr.api.ended, 409);

        const body: unknown = await request.json().catch(() => null);
        const selections = parseSelections(body);
        if (!selections) return fail(voteStr.api.invalidSelection, 400);
        if (selections.length > campaign.voteLimit) return fail(voteStr.api.overLimit(campaign.voteLimit), 400);
        if (selections.some((s) => (s.note?.length ?? 0) > MAX_NOTE_LENGTH)) return fail(voteStr.api.noteTooLong(MAX_NOTE_LENGTH), 400);
        if (!(await areBooksVotable(selections.map((s) => s.bookId), campaign.bookTypeIds))) return fail(voteStr.api.bookUnavailable, 400);

        const result = await castBallot(campaign.id, user.id, selections);
        if (result === "already_voted") return fail(voteStr.api.alreadyVoted, 409);

        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return fail(apiStr.internal, 500);
    }
}
