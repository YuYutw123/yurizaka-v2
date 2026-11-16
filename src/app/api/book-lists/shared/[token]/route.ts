/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors as apiStr } from "@/lib/strings";
import { isShareSlug } from "@/lib/searchTerm";

type Params = { params: Promise<{ token: string }> };

// GET /api/book-lists/shared/[token] — 公開，不需登入，token 為 8 碼 share_slug
export async function GET(_request: Request, { params }: Params) {
    try {
        const { token } = await params;
        // 代碼來自網址，並且會放進 ilike：只接受 8 碼十六進位，否則 `%` `_` 等萬用字元可以掃出任意書單
        if (!isShareSlug(token)) {
            return NextResponse.json({ message: apiStr.booklistUnavailable }, { status: 404 });
        }
        const supabase = getSupabaseAdmin();

        // slug = share_token 前 8 碼（大寫），用 ilike 匹配
        const { data: list, error: listError } = await supabase
            .from("user_book_lists")
            .select("id, name, description, is_public, created_at, user_id, users(username)")
            .ilike("share_token", `${token}%`)
            .eq("is_public", true)
            .maybeSingle();

        if (listError) {
            console.error(listError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }
        if (!list) {
            return NextResponse.json({ message: apiStr.booklistUnavailable }, { status: 404 });
        }

        // 透過 junction table 取得此書單的 user_book_ids
        const { data: listItems, error: itemsError } = await supabase
            .from("user_book_list_items")
            .select("user_book_id")
            .eq("list_id", list.id);

        if (itemsError) {
            console.error(itemsError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        const userBookIds = (listItems ?? []).map((i) => i.user_book_id);

        let books: any[] = [];
        if (userBookIds.length > 0) {
            const { data: userBooks, error: booksError } = await supabase
                .from("user_books")
                .select(`
                    id,
                    note,
                    created_at,
                    books(
                        id,
                        title,
                        isbn,
                        image_url,
                        author,
                        publisher,
                        edition,
                        language,
                        publish_date,
                        binding,
                        rating,
                        book_types(types(name))
                    )
                `)
                .in("id", userBookIds)
                .eq("user_id", list.user_id)
                .order("created_at", { ascending: true });

            if (booksError) {
                console.error(booksError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
            }

            books = (userBooks ?? []).map((row: any) => {
                const book = row.books;
                const typeNames = (book?.book_types as any[])?.map((bt: any) => {
                    if (Array.isArray(bt.types)) return bt.types[0]?.name;
                    return (bt.types as any)?.name;
                }).filter(Boolean) || [];
                const typeStr = typeNames.length > 0 ? typeNames.join("、") : null;

                return {
                    id: book?.id,
                    title: book?.title,
                    isbn: book?.isbn || (book?.id ? book.id.substring(0, 8).toUpperCase() : null),
                    imageUrl: book?.image_url,
                    author: book?.author,
                    publisher: book?.publisher,
                    edition: book?.edition,
                    language: book?.language,
                    publishDate: book?.publish_date,
                    binding: book?.binding,
                    rating: book?.rating,
                    type: typeStr,
                    note: row.note ?? "",
                    bookmarkedAt: row.created_at,
                };
            }).filter((b) => !!b.id);
        }

        return NextResponse.json({
            list: {
                name: list.name,
                description: list.description,
                created_at: list.created_at,
                author: (list as any).users?.username ?? null,
            },
            books,
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
