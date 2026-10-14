import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { reorderCarousels } from "@/lib/repositories/carouselRepository";
import { apiErrors as apiStr } from "@/lib/strings";

export async function POST(request: Request) {
    const user = (await requireAuth()) as { id: string; role: string };
    if (!user || (user.role !== "admin" && user.role !== "editor")) {
        return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
    }

    const payload = await request.json().catch(() => null);
    const orderedIds = Array.isArray(payload?.orderedIds)
        ? payload.orderedIds.filter((id: unknown) => typeof id === "string")
        : [];

    if (orderedIds.length === 0) {
        return NextResponse.json({ message: apiStr.missingField("orderedIds") }, { status: 400 });
    }

    await reorderCarousels(orderedIds);
    return NextResponse.json({ ok: true });
}
