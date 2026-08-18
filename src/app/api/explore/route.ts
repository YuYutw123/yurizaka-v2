/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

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
        const listIds = (listsData ?? []).map((l) => l.id);
        let itemsMap: Record<string, string[]> = {}; // listId → [imageUrl, ...]

        if (listIds.length > 0) {
            const { data: items } = await supabase
                .from("user_book_list_items")
                .select("list_id, user_books(books(image_url))")
                .in("list_id", listIds)
                .limit(listIds.length * 4);

            for (const item of (items ?? []) as any[]) {
                const listId = item.list_id;
                const img = (item.user_books as any)?.books?.image_url;
                if (!itemsMap[listId]) itemsMap[listId] = [];
                if (img && itemsMap[listId].length < 3) {
                    itemsMap[listId].push(img);
                }
            }
        }

        const lists = (listsData ?? []).map((l: any) => ({
            id: l.id,
            name: l.name,
            description: l.description,
            share_slug: l.share_token.substring(0, 8).toUpperCase(),
            created_at: l.created_at,
            author: l.users?.username ?? null,
            coverImages: itemsMap[l.id] ?? [],
            book_count: itemsMap[l.id]?.length ?? 0, // 僅近期取樣數，真實數量另計
        }));

        // 取真實書籍數量
        if (listIds.length > 0) {
            const { data: counts } = await supabase
                .from("user_book_list_items")
                .select("list_id")
                .in("list_id", listIds);
            const countMap: Record<string, number> = {};
            for (const row of (counts ?? []) as any[]) {
                countMap[row.list_id] = (countMap[row.list_id] ?? 0) + 1;
            }
            for (const l of lists) {
                l.book_count = countMap[l.id] ?? 0;
            }
        }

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
            author: row.users?.username ?? "讀者",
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
            author: row.users?.username ?? "讀者",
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
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
