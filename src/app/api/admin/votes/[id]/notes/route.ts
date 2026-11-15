import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/requireAdmin";
import { listCampaignNotes } from "@/lib/repositories/voteRepository";
import { apiErrors as apiStr } from "@/lib/strings";

// GET /api/admin/votes/[id]/notes — 活動的所有留言（僅 admin；活動進行中也可以查看，方便事先審核）
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
    const admin = await requireAdmin();
    if (admin.response) return admin.response;
    try {
        const { id } = await params;
        return NextResponse.json({ notes: await listCampaignNotes(id) });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
