import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/requireAdmin";
import { writeAuditLog } from "@/lib/auditLogger";
import { createVoteSetting, listAdminVoteCampaigns } from "@/lib/repositories/voteRepository";
import { parseVoteSettingInput } from "@/lib/voteConfig";
import { apiErrors as apiStr } from "@/lib/strings";
import { voteSettingErrorMessage } from "./voteSettingErrors";

// GET /api/admin/votes — 所有投票活動與投票人數（僅 admin）
export async function GET() {
    const admin = await requireAdmin();
    if (admin.response) return admin.response;
    try {
        return NextResponse.json({ campaigns: await listAdminVoteCampaigns() });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}

// POST /api/admin/votes — 新增投票活動（僅 admin）
export async function POST(request: Request) {
    const admin = await requireAdmin();
    if (admin.response) return admin.response;
    try {
        const parsed = parseVoteSettingInput(await request.json().catch(() => null));
        if ("error" in parsed) return NextResponse.json({ message: voteSettingErrorMessage(parsed.error) }, { status: 400 });

        const created = await createVoteSetting(parsed.input);
        await writeAuditLog(admin.user.id, "CREATE", "vote_settings", created.id, null, created);
        return NextResponse.json({ id: created.id }, { status: 201 });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
