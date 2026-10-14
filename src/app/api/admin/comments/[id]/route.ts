import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors as apiStr } from "@/lib/strings";

export async function DELETE(request: Request, props: { params: Promise<{ id: string }> }) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const params = await props.params;
        const targetId = params.id;
        const url = new URL(request.url);
        const type = url.searchParams.get("type") || "article";

        const supabase = getSupabaseAdmin();

        if (type === "book") {
            const { data: beforeRating } = await supabase
                .from("book_ratings")
                .select("deleted_at")
                .eq("id", targetId)
                .maybeSingle();

            const { error } = await supabase
                .from("book_ratings")
                .update({ deleted_at: new Date().toISOString() })
                .eq("id", targetId);

            if (error) throw error;

            const { writeAuditLog } = await import("@/lib/auditLogger");
            await writeAuditLog(user.id, "DELETE", "book_ratings", targetId, { deleted_at: beforeRating?.deleted_at ?? null }, null);
        } else {
            const { data: beforeComment } = await supabase
                .from("comments")
                .select("deleted_at")
                .eq("id", targetId)
                .maybeSingle();

            const { error } = await supabase
                .from("comments")
                .update({ deleted_at: new Date().toISOString() })
                .eq("id", targetId);

            if (error) throw error;

            const { writeAuditLog } = await import("@/lib/auditLogger");
            await writeAuditLog(user.id, "DELETE", "comments", targetId, { deleted_at: beforeComment?.deleted_at ?? null }, null);
        }

        return NextResponse.json({ success: true });
    } catch (err: unknown) {
        console.error((err instanceof Error ? err.message : String(err)) || "Internal Server Error");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
