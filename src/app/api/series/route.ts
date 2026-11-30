import { NextResponse } from "next/server";
import { requireEditor } from "@/server/requireEditor";
import { writeAuditLog } from "@/lib/auditLogger";
import { computeSeriesStats, countBooks, createSeries, listSeries, normalizeSeriesName } from "@/lib/repositories/seriesRepository";
import { apiErrors as apiStr, dashboard as dashStr } from "@/lib/strings";

// GET /api/series — 所有系列與書籍數量（後台：系列管理、書籍表單的自動完成）
export async function GET() {
    const auth = await requireEditor();
    if (auth.response) return auth.response;
    try {
        const [series, totalBooks] = await Promise.all([listSeries(), countBooks()]);
        return NextResponse.json({ series, stats: computeSeriesStats(series, totalBooks) });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

// POST /api/series { name } — 新增系列
export async function POST(request: Request) {
    const auth = await requireEditor();
    if (auth.response) return auth.response;
    try {
        const body = (await request.json().catch(() => null)) as { name?: unknown } | null;
        const name = normalizeSeriesName(body?.name);
        if (!name) return NextResponse.json({ error: dashStr.books.seriesInvalidName }, { status: 400 });

        const created = await createSeries(name);
        if (created === "exists") return NextResponse.json({ error: dashStr.books.seriesExists }, { status: 409 });

        await writeAuditLog(auth.user.id, "CREATE", "series", created.id, null, created);
        return NextResponse.json({ ...created, bookCount: 0 });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
