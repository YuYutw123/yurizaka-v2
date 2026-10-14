import { NextResponse } from "next/server";
import { createCarousel, listCarousels } from "@/lib/repositories/carouselRepository";
import { requireAuth } from "@/server/requireAuth";
import { writeAuditLog } from "@/lib/auditLogger";
import { apiErrors as apiStr } from "@/lib/strings";

export async function GET() {
    const items = await listCarousels();
    return NextResponse.json({ items });
}

export async function POST(request: Request) {
    const user = await requireAuth();
    if (!user || (user.role !== "admin" && user.role !== "editor")) {
        return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
    }
    const payload = await request.json();
    const carousel = await createCarousel(payload);
    await writeAuditLog(user.id, 'CREATE', 'carousels', carousel.id, null, carousel);
    return NextResponse.json({ id: carousel.id }, { status: 201 });
}
