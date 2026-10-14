import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors as apiStr } from "@/lib/strings";

export async function POST(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const params = await props.params;
        const targetId = params.id;

        const supabase = getSupabaseAdmin();
        const { error } = await supabase
            .from("user_book_lists")
            .update({ is_public: false })
            .eq("id", targetId);

        if (error) throw error;

        return NextResponse.json({ success: true });
    } catch (err: unknown) {
        console.error((err instanceof Error ? err.message : String(err)) || "Internal Server Error");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
