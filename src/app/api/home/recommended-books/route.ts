import { NextResponse } from "next/server";
import { getRecommendedBooks } from "@/lib/repositories/homeRepository";
import { apiErrors as apiStr } from "@/lib/strings";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(10, Math.max(1, Number(searchParams.get("limit")) || 3));

    try {
        return NextResponse.json({ books: await getRecommendedBooks(limit) });
    } catch (error) {
        console.error("[GET /api/home/recommended-books]", error);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
