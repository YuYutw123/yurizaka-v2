import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const params = await props.params;
        const targetId = params.id;

        const supabase = getSupabaseAdmin();
        const { error } = await supabase
            .from("comments")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", targetId);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (err: any) {
        return NextResponse.json({ message: err.message || "Internal Server Error" }, { status: 500 });
    }
}
