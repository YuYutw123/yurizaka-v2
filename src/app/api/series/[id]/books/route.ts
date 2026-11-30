import { NextResponse } from "next/server";
import { requireEditor } from "@/server/requireEditor";
import { writeAuditLog } from "@/lib/auditLogger";
import { MAX_ASSIGN_BOOKS, getSeries, listSeriesBooks, setBooksSeries } from "@/lib/repositories/seriesRepository";
import { isUuid } from "@/lib/voteConfig";
import { apiErrors as apiStr } from "@/lib/strings";

type Context = { params: Promise<{ id: string }> };

// GET /api/series/[id]/books — 系列內的書
export async function GET(_request: Request, { params }: Context) {
    const auth = await requireEditor();
    if (auth.response) return auth.response;
    try {
        const { id } = await params;
        return NextResponse.json({ books: await listSeriesBooks(id) });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

// POST /api/series/[id]/books { action: "add" | "remove", bookIds } — 把書歸入系列 / 移出系列
export async function POST(request: Request, { params }: Context) {
    const auth = await requireEditor();
    if (auth.response) return auth.response;
    try {
        const { id } = await params;
        const body = (await request.json().catch(() => null)) as { action?: unknown; bookIds?: unknown } | null;
        const bookIds = body?.bookIds;
        if ((body?.action !== "add" && body?.action !== "remove") || !Array.isArray(bookIds) || bookIds.length === 0 || bookIds.length > MAX_ASSIGN_BOOKS || !bookIds.every(isUuid)) {
            return NextResponse.json({ error: apiStr.invalidFormData }, { status: 400 });
        }
        if (!(await getSeries(id))) return NextResponse.json({ error: apiStr.notFound }, { status: 404 });

        // 移出時只處理目前確實屬於這個系列的書，避免誤把別的系列的書清掉
        const targets =
            body.action === "remove" ? (await listSeriesBooks(id)).map((b) => b.id).filter((bookId) => (bookIds as string[]).includes(bookId)) : (bookIds as string[]);
        const changes = await setBooksSeries(body.action === "add" ? id : null, targets);

        await Promise.all(changes.map((c) => writeAuditLog(auth.user.id, "UPDATE", "books", c.bookId, c.before, c.after)));
        return NextResponse.json({ ok: true, changed: changes.length });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
