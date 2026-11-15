import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/requireAdmin";
import { writeAuditLog } from "@/lib/auditLogger";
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
        // 稽核紀錄只保留活動本身（可還原）；選票已一併刪除，無法還原
        await writeAuditLog(admin.user.id, "DELETE", "vote_settings", id, deleted.record, null);
        return NextResponse.json({ ok: true, deletedVotes: deleted.deletedVotes });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
