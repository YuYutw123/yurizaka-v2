import { NextResponse } from "next/server";
import { requireEditor } from "@/server/requireEditor";
import { listPublishers } from "@/lib/repositories/publisherRepository";
import { apiErrors as apiStr } from "@/lib/strings";

// GET /api/books/publishers — 目前書籍用過的出版社與數量，書最多的排最前面（後台書籍表單自動完成用）
export async function GET() {
    const auth = await requireEditor();
    if (auth.response) return auth.response;
    try {
        return NextResponse.json({ publishers: await listPublishers() });
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
