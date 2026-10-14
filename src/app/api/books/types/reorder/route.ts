import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { apiErrors as apiStr } from "@/lib/strings";

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (!user || (user.role !== "admin" && user.role !== "editor")) {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const { orderedIds } = await request.json();
        if (!Array.isArray(orderedIds)) {
            return NextResponse.json({ error: apiStr.missingField("orderedIds") }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();

        // Perform parallel updates to set sort_order
        const updates = orderedIds.map((id, index) =>
            supabase
                .from("types")
                .update({ sort_order: index })
                .eq("id", id)
        );

        const results = await Promise.all(updates);

        // Check if any update failed
        for (const res of results) {
            if (res.error) {
                console.error(res.error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
            }
        }

        return NextResponse.json({ ok: true });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
