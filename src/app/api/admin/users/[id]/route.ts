import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function PUT(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const params = await props.params;
        const targetId = params.id;
        const body = await request.json();
        
        if (typeof body.is_suspended !== "boolean") {
            return NextResponse.json({ message: "Invalid payload" }, { status: 400 });
        }

        if (targetId === user.id) {
            return NextResponse.json({ message: "不能停權自己" }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();
        const { error } = await supabase
            .from("users")
            .update({ is_suspended: body.is_suspended })
            .eq("id", targetId);

        if (error) throw error;

        return NextResponse.json({ success: true, is_suspended: body.is_suspended });
    } catch (err: any) {
        return NextResponse.json({ message: err.message || "Internal Server Error" }, { status: 500 });
    }
}

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const params = await props.params;
        const targetId = params.id;

        if (targetId === user.id) {
            return NextResponse.json({ message: "不能刪除自己" }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();
        const { error } = await supabase
            .from("users")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", targetId);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (err: any) {
        return NextResponse.json({ message: err.message || "Internal Server Error" }, { status: 500 });
    }
}
