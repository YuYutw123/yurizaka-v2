import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/requireAdmin";
import { writeAuditLog } from "@/lib/auditLogger";
import { removeVoteNote } from "@/lib/repositories/voteRepository";
import { apiErrors as apiStr, dashboard as dashStr } from "@/lib/strings";

// DELETE /api/admin/votes/notes/[itemId] — 移除一則留言（僅 admin；選票本身不受影響，可從系統日誌還原）
export async function DELETE(_request: Request, { params }: { params: Promise<{ itemId: string }> }) {
    const admin = await requireAdmin();
    if (admin.response) return admin.response;
    try {
        const { itemId } = await params;
        const removed = await removeVoteNote(itemId);
        if (!removed) return NextResponse.json({ message: dashStr.votes.notes.notFound }, { status: 404 });
        await writeAuditLog(admin.user.id, "UPDATE", "vote_items", itemId, removed.before, removed.after);
        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
