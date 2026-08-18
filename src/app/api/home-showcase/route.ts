import { NextResponse } from "next/server";
import { getHomeShowcasePage } from "@/lib/repositories/homeRepository";

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
    try {
        const url = new URL(request.url);
        const page = Number(url.searchParams.get("page") ?? "1");
        const size = Number(url.searchParams.get("size") ?? "8");
        const sort = url.searchParams.get("sort") ?? undefined;

        const data = await getHomeShowcasePage(Math.max(1, page), Math.max(1, size), sort ?? undefined);

        return NextResponse.json(data);
    } catch (error) {
        console.error("Failed to get home showcase page:", error);
        const message = error instanceof Error ? error.message : String(error);
        console.error(message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
