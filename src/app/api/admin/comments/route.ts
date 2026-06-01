import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export async function GET(request: Request) {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const url = new URL(request.url);
        const page = parseInt(url.searchParams.get("page") || "1", 10);
        const limit = parseInt(url.searchParams.get("limit") || "20", 10);
        const sortBy = url.searchParams.get("sortBy") || "created_at";
        const sortOrder = url.searchParams.get("sortOrder") || "desc";
        const offset = (page - 1) * limit;

        const supabase = getSupabaseAdmin();

        const countQuery = supabase
            .from("comments")
            .select("id", { count: "exact", head: true })
            .is("deleted_at", null);

        const { count, error: countError } = await countQuery;
        if (countError) throw countError;

        const query = supabase
            .from("comments")
            .select(`
                id, 
                content, 
                created_at,
                user_id,
                users(username, email),
                article_id,
                articles(title, slug)
            `)
            .is("deleted_at", null)
            .order(sortBy, { ascending: sortOrder === "asc" })
            .range(offset, offset + limit - 1);

        const { data, error } = await query;
        if (error) throw error;

        const formattedComments = data.map((c: any) => ({
            id: c.id,
            content: c.content,
            created_at: c.created_at,
            user_id: c.user_id,
            username: c.users?.username || c.users?.email || "Unknown",
            user_suspended: c.users?.is_suspended || false,
            article_id: c.article_id,
            article_title: c.articles?.title || "未知文章",
            article_slug: c.articles?.slug
        }));

        return NextResponse.json({
            comments: formattedComments,
            total: count || 0
        });

    } catch (err: any) {
        return NextResponse.json({ message: err.message || "Internal Server Error" }, { status: 500 });
    }
}
