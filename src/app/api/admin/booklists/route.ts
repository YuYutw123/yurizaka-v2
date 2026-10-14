/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors as apiStr } from "@/lib/strings";

export async function GET(request: Request) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const url = new URL(request.url);
        const page = parseInt(url.searchParams.get("page") || "1", 10);
        const limit = parseInt(url.searchParams.get("limit") || "20", 10);
        const sortBy = url.searchParams.get("sortBy") || "created_at";
        const sortOrder = url.searchParams.get("sortOrder") || "desc";
        const offset = (page - 1) * limit;

        const supabase = getSupabaseAdmin();

        const countQuery = supabase
            .from("user_book_lists")
            .select("id", { count: "exact", head: true })
            .eq("is_public", true);

        const { count, error: countError } = await countQuery;
        if (countError) throw countError;

        const query = supabase
            .from("user_book_lists")
            .select(`
                id,
                name,
                description,
                created_at,
                user_id,
                users(username, email)
            `)
            .eq("is_public", true)
            .order(sortBy, { ascending: sortOrder === "asc" })
            .range(offset, offset + limit - 1);

        const { data, error } = await query;
        if (error) throw error;

        const formattedBooklists = data.map((b: any) => ({
            id: b.id,
            name: b.name,
            description: b.description,
            created_at: b.created_at,
            user_id: b.user_id,
            username: b.users?.username || b.users?.email || "Unknown",
            user_suspended: b.users?.is_suspended || false
        }));

        return NextResponse.json({
            booklists: formattedBooklists,
            total: count || 0
        });

    } catch (err: unknown) {
        console.error((err instanceof Error ? err.message : String(err)) || "Internal Server Error");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
