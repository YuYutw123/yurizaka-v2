import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/requireAdmin";
import { writeAuditLog } from "@/lib/auditLogger";
import { VOTE_BALLOTS_KEY, VOTE_SETTINGS_TARGET_TYPE } from "@/lib/auditTargets";
import { deleteVoteSetting, updateVoteSetting } from "@/lib/repositories/voteRepository";
import { parseVoteSettingInput } from "@/lib/voteConfig";
import { apiErrors as apiStr, dashboard as dashStr } from "@/lib/strings";
import { voteSettingErrorMessage } from "../voteSettingErrors";

type RouteContext = { params: Promise<{ id: string }> };
const errStr = dashStr.votes.errors;

// PATCH /api/admin/votes/[id] — 更新投票活動（僅 admin）
export async function PATCH(request: Request, { params }: RouteContext) {
    const admin = await requireAdmin();
    if (admin.response) return admin.response;
    try {
        const { id } = await params;
        const parsed = parseVoteSettingInput(await request.json().catch(() => null));
        if ("error" in parsed) return NextResponse.json({ message: voteSettingErrorMessage(parsed.error) }, { status: 400 });

        const updated = await updateVoteSetting(id, parsed.input);
        if (!updated) return NextResponse.json({ message: errStr.notFound }, { status: 404 });
        await writeAuditLog(admin.user.id, "UPDATE", "vote_settings", id, updated.before, updated.after);
        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}

// DELETE /api/admin/votes/[id] — 刪除投票活動與它的所有選票（僅 admin）
export async function DELETE(_request: Request, { params }: RouteContext) {
    const admin = await requireAdmin();
    if (admin.response) return admin.response;
    try {
        const { id } = await params;
        const deleted = await deleteVoteSetting(id);
        if (!deleted) return NextResponse.json({ message: errStr.notFound }, { status: 404 });
        // 被一併刪除的選票存進稽核紀錄，從系統日誌還原活動時會連同選票與留言一起放回去
        await writeAuditLog(admin.user.id, "DELETE", VOTE_SETTINGS_TARGET_TYPE, id, { ...deleted.record, [VOTE_BALLOTS_KEY]: deleted.ballots }, null);
        return NextResponse.json({ ok: true, deletedVotes: deleted.ballots.votes.length });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
