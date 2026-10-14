import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import {
    deleteCarousel,
    getCarouselById,
    updateCarousel,
} from "@/lib/repositories/carouselRepository";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { writeAuditLog } from "@/lib/auditLogger";
import { apiErrors as apiStr } from "@/lib/strings";

type ParamsPromise = Promise<{ id: string }>;

export async function GET(_req: Request, { params }: { params: ParamsPromise }) {
    const { id } = await params;
    const carousel = await getCarouselById(id);
    if (!carousel) return NextResponse.json({ message: apiStr.notFound }, { status: 404 });
    return NextResponse.json({ carousel });
}

export async function PUT(request: Request, { params }: { params: ParamsPromise }) {
    const user = await requireAuth();
    if (!user || (user.role !== "admin" && user.role !== "editor")) {
        return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
    }
    const { id } = await params;
    const payload = await request.json();

    const supabase = getSupabaseAdmin();
    const { data: beforeData } = await supabase.from("carousels").select("*").eq("id", id).single();

    const carousel = await updateCarousel(id, payload);

    if (beforeData) {
        const { data: afterData } = await supabase.from("carousels").select("*").eq("id", id).single();
        await writeAuditLog(user.id, 'UPDATE', 'carousels', id, beforeData, afterData);
    }

    return NextResponse.json({ carousel });
}

export async function DELETE(_req: Request, { params }: { params: ParamsPromise }) {
    const user = await requireAuth();
    if (!user || (user.role !== "admin" && user.role !== "editor")) {
        return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
    }
    const { id } = await params;

    const supabase = getSupabaseAdmin();
    const { data: beforeData } = await supabase.from("carousels").select("*").eq("id", id).single();

    await deleteCarousel(id);

    if (beforeData) {
        await writeAuditLog(user.id, 'DELETE', 'carousels', id, beforeData, null);
    }

    return NextResponse.json({ ok: true });
}
