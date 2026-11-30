import { NextResponse } from "next/server";
import { requireEditor } from "@/server/requireEditor";
import { writeAuditLog } from "@/lib/auditLogger";
import { deleteSeries, normalizeSeriesName, renameSeries } from "@/lib/repositories/seriesRepository";
import { apiErrors as apiStr, dashboard as dashStr } from "@/lib/strings";

type Context = { params: Promise<{ id: string }> };

/** 書籍的系列欄位異動逐本寫進稽核紀錄，還原時可以把書放回原本的系列 */
async function logBookChanges(userId: string, changes: { bookId: string; before: unknown; after: unknown }[]): Promise<void> {
    await Promise.all(changes.map((c) => writeAuditLog(userId, "UPDATE", "books", c.bookId, c.before, c.after)));
}

// PUT /api/series/[id] { name } — 改名（系列內書籍的 series_name 一併更新）
export async function PUT(request: Request, { params }: Context) {
    const auth = await requireEditor();
    if (auth.response) return auth.response;
    try {
        const { id } = await params;
        const body = (await request.json().catch(() => null)) as { name?: unknown } | null;
        const name = normalizeSeriesName(body?.name);
        if (!name) return NextResponse.json({ error: dashStr.books.seriesInvalidName }, { status: 400 });

        const result = await renameSeries(id, name);
        if (result === null) return NextResponse.json({ error: apiStr.notFound }, { status: 404 });
        if (result === "exists") return NextResponse.json({ error: dashStr.books.seriesExists }, { status: 409 });

        await writeAuditLog(auth.user.id, "UPDATE", "series", id, result.before, result.after);
        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

// DELETE /api/series/[id] — 刪除系列（書籍保留，只是不再屬於任何系列）
export async function DELETE(_request: Request, { params }: Context) {
    const auth = await requireEditor();
    if (auth.response) return auth.response;
    try {
        const { id } = await params;
        const result = await deleteSeries(id);
        if (!result) return NextResponse.json({ error: apiStr.notFound }, { status: 404 });

        await logBookChanges(auth.user.id, result.changes);
        await writeAuditLog(auth.user.id, "DELETE", "series", id, result.row, null);
        return NextResponse.json({ ok: true });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
