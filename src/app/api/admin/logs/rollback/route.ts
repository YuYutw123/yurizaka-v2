import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { rollbackAuditLog, writeAuditLog } from "@/lib/auditLogger";
import { apiErrors as apiStr } from "@/lib/strings";

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (!user || user.role !== "admin") {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const { logId } = await request.json();

        if (!logId) {
            return NextResponse.json({ message: apiStr.logIdRequired }, { status: 400 });
        }

        const success = await rollbackAuditLog(logId);

        if (success) {
            // Optionally, we could log the rollback action itself to keep a trail of rollbacks
            await writeAuditLog(user.id, 'UPDATE', 'logs', logId, null, { rollbacked: true });
            return NextResponse.json({ success: true });
        }

        console.error("Failed to rollback");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });

    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
