/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { bookPath } from "@/lib/bookUrl";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors as apiStr, apiFallbacks as apiFb } from "@/lib/strings";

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
        const fetchLimit = offset + limit;

        const supabase = getSupabaseAdmin();

        // 1) Fetch total count from both tables
        const [commentsCountRes, ratingsCountRes] = await Promise.all([
            supabase.from("comments").select("id", { count: "exact", head: true }).is("deleted_at", null),
            supabase.from("book_ratings").select("id", { count: "exact", head: true }).is("deleted_at", null)
        ]);

        const totalCount = (commentsCountRes.count || 0) + (ratingsCountRes.count || 0);

        // 2) Fetch data from both tables
        const [commentsRes, ratingsRes] = await Promise.all([
            supabase
                .from("comments")
                .select(`
                    id, 
                    content, 
                    created_at,
                    user_id,
                    users(username, email, is_suspended),
                    article_id,
                    articles(title, slug)
                `)
                .is("deleted_at", null)
                .order(sortBy, { ascending: sortOrder === "asc" })
                .limit(fetchLimit),
            supabase
                .from("book_ratings")
                .select(`
                    id, 
                    comment, 
                    created_at,
                    user_id,
                    users(username, email, is_suspended),
                    book_id,
                    books(id, title, isbn)
                `)
                .is("deleted_at", null)
                .order(sortBy, { ascending: sortOrder === "asc" })
                .limit(fetchLimit)
        ]);

        if (commentsRes.error) throw commentsRes.error;
        if (ratingsRes.error) throw ratingsRes.error;

        const articleComments = (commentsRes.data || []).map((c: any) => ({
            id: c.id,
            content: c.content,
            created_at: c.created_at,
            user_id: c.user_id,
            username: c.users?.username || c.users?.email || "Unknown",
            user_suspended: c.users?.is_suspended || false,
            target_id: c.article_id,
            target_title: c.articles?.title || apiFb.unknownArticle,
            target_slug: c.articles?.slug ? `/posts/${c.articles.slug}` : null,
            type: "article" as const
        }));

        const bookComments = (ratingsRes.data || []).map((r: any) => ({
            id: r.id,
            content: r.comment || apiFb.ratingOnly,
            created_at: r.created_at,
            user_id: r.user_id,
            username: r.users?.username || r.users?.email || "Unknown",
            user_suspended: r.users?.is_suspended || false,
            target_id: r.book_id,
            target_title: r.books?.title || apiFb.unknownBook,
            target_slug: r.books ? bookPath(r.books) : null,
            type: "book" as const
        }));

        // Merge, sort, and slice
        const merged = [...articleComments, ...bookComments].sort((a, b) => {
            const timeA = new Date(a.created_at).getTime();
            const timeB = new Date(b.created_at).getTime();
            if (sortOrder === "asc") {
                return timeA - timeB;
            } else {
                return timeB - timeA;
            }
        });

        const paginated = merged.slice(offset, offset + limit);

        return NextResponse.json({
            comments: paginated,
            total: totalCount
        });

    } catch (err: unknown) {
        console.error((err instanceof Error ? err.message : String(err)) || "Internal Server Error");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
