import { NextResponse } from "next/server";
import { getExploreFeed } from "@/lib/repositories/exploreRepository";
import { apiErrors as apiStr } from "@/lib/strings";

// GET /api/explore — 公開書單 + 最新評論（不需登入）
export async function GET() {
    try {
        return NextResponse.json(await getExploreFeed());
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
