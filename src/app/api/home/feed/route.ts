import { NextResponse } from "next/server";
import { listFeedItems } from "@/lib/repositories/homeRepository";
import { apiErrors as apiStr } from "@/lib/strings";

export const dynamic = "force-dynamic";

const MAX_PAGE_SIZE = 50;

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    if (!category) {
        return NextResponse.json({ error: apiStr.missingField("category") }, { status: 400 });
    }

    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const size = Math.min(MAX_PAGE_SIZE, Math.max(1, Number(searchParams.get("size")) || 4));

    try {
        return NextResponse.json(await listFeedItems(category, page, size));
    } catch (error) {
        console.error("[GET /api/home/feed]", error);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
