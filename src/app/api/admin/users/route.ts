/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors as apiStr } from "@/lib/strings";
import { buildIlikeOr } from "@/lib/searchTerm";

export async function GET(request: Request) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const url = new URL(request.url);
        const page = parseInt(url.searchParams.get("page") || "1", 10);
        const limit = parseInt(url.searchParams.get("limit") || "20", 10);
        // 搜尋字詞清理後才放進篩選條件（見 lib/searchTerm.ts）
        const searchFilter = buildIlikeOr(["username", "email"], url.searchParams.get("search"));
        const sortBy = url.searchParams.get("sortBy") || "created_at";
        const sortOrder = url.searchParams.get("sortOrder") || "desc";
        const offset = (page - 1) * limit;

        const supabase = getSupabaseAdmin();

        // 1) Fetch total count
        let countQuery = supabase
            .from("users")
            .select("id", { count: "exact", head: true })
            .is("deleted_at", null);

        if (searchFilter) {
            countQuery = countQuery.or(searchFilter);
        }

        const { count, error: countError } = await countQuery;
        if (countError) throw countError;

        // 2) Fetch users
        let query = supabase
            .from("users")
            .select(`
                id, 
                created_at, 
                username, 
                email, 
                is_suspended,
                user_roles(roles(name)),
                comments(count),
                user_book_lists(is_public)
            `)
            .is("deleted_at", null)
            .order(sortBy, { ascending: sortOrder === "asc" })
            .range(offset, offset + limit - 1);

        if (searchFilter) {
            query = query.or(searchFilter);
        }

        const { data, error } = await query;
        if (error) throw error;

        const formattedUsers = data.map((u: any) => ({
            id: u.id,
            created_at: u.created_at,
            username: u.username || u.email,
            email: u.email,
            is_suspended: u.is_suspended,
            role: u.user_roles?.[0]?.roles?.name || "viewer",
            comment_count: u.comments?.[0]?.count || 0,
            public_booklist_count: u.user_book_lists?.filter((list: any) => list.is_public).length || 0
        }));

        return NextResponse.json({
            users: formattedUsers,
            total: count || 0
        });

    } catch (err: unknown) {
        console.error((err instanceof Error ? err.message : String(err)) || "Internal Server Error");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
