/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { getBooklistPreviews } from "@/lib/repositories/booklistRepository";
import { apiErrors as apiStr, apiFallbacks as apiFb } from "@/lib/strings";

// GET /api/explore — 公開書單 + 最新評論（不需登入）
export async function GET() {
    try {
        const supabase = getSupabaseAdmin();

        // 1. 公開書單（最新 6 個）
        const { data: listsData } = await supabase
            .from("user_book_lists")
            .select("id, name, description, share_token, created_at, user_id, users(username)")
            .eq("is_public", true)
            .order("created_at", { ascending: false })
            .limit(6);

        // 取得各書單的書籍數量 + 前三本封面
        const previews = await getBooklistPreviews((listsData ?? []).map((l) => l.id));

        const lists = (listsData ?? []).map((l: any) => ({
            id: l.id,
            name: l.name,
            description: l.description,
            share_slug: l.share_token.substring(0, 8).toUpperCase(),
            created_at: l.created_at,
            author: l.users?.username ?? null,
            coverImages: previews[l.id]?.coverImages ?? [],
            book_count: previews[l.id]?.bookCount ?? 0,
        }));

        // 2a. 文章評論（最新）
        const { data: commentsData } = await supabase
            .from("comments")
            .select(`
                id,
                content,
                created_at,
                users(username),
                articles(id, title, slug)
            `)
            .order("created_at", { ascending: false })
            .limit(6);

        const articleComments = (commentsData ?? []).map((row: any) => ({
            id: `ac-${row.id}`,
            type: "article" as const,
            content: row.content,
            createdAt: row.created_at,
            author: row.users?.username ?? apiFb.reader,
            article: row.articles
                ? { id: row.articles.id, title: row.articles.title, slug: row.articles.slug }
                : null,
            book: null as null,
            rating: null as null,
        }));

        // 2b. 書籍評分 + 評論（book_ratings.comment 非空）
        const { data: bookRatingsData } = await supabase
            .from("book_ratings")
            .select(`
                id,
                comment,
                rating,
                created_at,
                users(username),
                books(id, title, isbn, image_url, author)
            `)
            .not("comment", "is", null)
            .neq("comment", "")
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .limit(6);

        const bookComments = (bookRatingsData ?? []).map((row: any) => ({
            id: `br-${row.id}`,
            type: "book" as const,
            content: row.comment,
            createdAt: row.created_at,
            author: row.users?.username ?? apiFb.reader,
            article: null as null,
            book: row.books
                ? {
                      id: row.books.id,
                      title: row.books.title,
                      isbn: row.books.isbn || (row.books.id ? row.books.id.substring(0, 8).toUpperCase() : null),
                      imageUrl: row.books.image_url,
                      author: row.books.author,
                  }
                : null,
            rating: row.rating as number | null,
        }));

        // 合併 + 按時間排序，取最新 6 筆
        const comments = [...articleComments, ...bookComments]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 6);

        return NextResponse.json({ lists, comments });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
