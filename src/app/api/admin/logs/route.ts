import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { apiErrors as apiStr } from "@/lib/strings";

export async function GET(request: Request) {
    try {
        const user = await requireAuth();
        if (!user || user.role !== "admin") {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const url = new URL(request.url);
        const pageParam = url.searchParams.get("page");
        const limitParam = url.searchParams.get("limit");
        
        const page = pageParam ? Math.max(1, parseInt(pageParam, 10)) : 1;
        const limit = limitParam ? Math.max(1, parseInt(limitParam, 10)) : 20;

        const supabase = getSupabaseAdmin();

        const from = (page - 1) * limit;
        const to = from + limit - 1;

        const { data, count, error } = await supabase
            .from("logs")
            .select("*, users(username, email)", { count: "exact" })
            .order("created_at", { ascending: false })
            .range(from, to);

        if (error) {
            console.error("Failed to load logs:", error);
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        return NextResponse.json({
            logs: data ?? [],
            total: count ?? 0,
            page,
            limit
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
