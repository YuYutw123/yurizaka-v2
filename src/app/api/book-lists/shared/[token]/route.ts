import { NextResponse } from "next/server";
import { getSharedBooklist } from "@/lib/repositories/sharedBooklistRepository";
import { apiErrors as apiStr } from "@/lib/strings";

type Params = { params: Promise<{ token: string }> };

// GET /api/book-lists/shared/[token] — 公開，不需登入，token 為 8 碼 share_slug
export async function GET(_request: Request, { params }: Params) {
    try {
        const { token } = await params;
        const data = await getSharedBooklist(token);
        if (!data) return NextResponse.json({ message: apiStr.booklistUnavailable }, { status: 404 });
        return NextResponse.json(data);
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
