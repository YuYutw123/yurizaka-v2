/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";

export async function GET(request: Request) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const url = new URL(request.url);
        const bookId = url.searchParams.get("bookId");

        const supabase = getSupabaseAdmin();

        if (bookId) {
            const { data, error } = await supabase
                .from("user_books")
                .select("id")
                .eq("user_id", user.id)
                .eq("book_id", bookId)
                .maybeSingle();

            if (error) {
                console.error(error.message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
            }

            return NextResponse.json({ bookmarked: !!data });
        } else {
            // 查詢所有收藏 + 各書所屬的書單（多對多）
            const { data, error } = await supabase
                .from("user_books")
                .select(`
                    id,
                    created_at,
                    note,
                    books(id, title, isbn, image_url, author),
                    user_book_list_items(
                        list_id,
                        user_book_lists(name)
                    )
                `)
                .eq("user_id", user.id)
                .order("created_at", { ascending: false });

            if (error) {
                console.error(error.message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
            }

            const bookmarks = (data ?? []).map((row: any) => {
                const items: any[] = (row.user_book_list_items as any) ?? [];
                return {
                    userBookId: row.id,
                    id: row.books?.id,
                    title: row.books?.title,
                    isbn: row.books?.isbn || (row.books?.id ? row.books.id.substring(0, 8).toUpperCase() : null),
                    imageUrl: row.books?.image_url,
                    author: row.books?.author,
                    bookmarkedAt: row.created_at,
                    note: row.note ?? "",
                    listIds: items.map((i: any) => i.list_id),
                    listNames: items.map((i: any) => (i.user_book_lists as any)?.name ?? ""),
                };
            }).filter((item) => !!item.id);

            return NextResponse.json(bookmarks);
        }
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        if (user.is_suspended) {
            return NextResponse.json({ message: "Account suspended" }, { status: 403 });
        }

        const { bookId } = await request.json().catch(() => ({}));
        if (!bookId) {
            return NextResponse.json({ message: "Missing bookId" }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();

        const { data: existing, error: checkError } = await supabase
            .from("user_books")
            .select("id")
            .eq("user_id", user.id)
            .eq("book_id", bookId)
            .maybeSingle();

        if (checkError) {
            console.error(checkError.message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
        }

        if (existing) {
            const { data: listItems, error: listError } = await supabase
                .from("user_book_list_items")
                .select("list_id")
                .eq("user_book_id", existing.id)
                .limit(1);
            
            if (listError) {
                console.error(listError.message);
                return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
            }

            if (listItems && listItems.length > 0) {
                return NextResponse.json({ error: "Has_Lists" }, { status: 409 });
            }

            const { error: deleteError } = await supabase
                .from("user_books")
                .delete()
                .eq("id", existing.id);

            if (deleteError) {
                console.error(deleteError.message);
                return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
            }

            return NextResponse.json({ bookmarked: false });
        } else {
            const { error: insertError } = await supabase
                .from("user_books")
                .insert({ user_id: user.id, book_id: bookId });

            if (insertError) {
                console.error(insertError.message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
            }

            return NextResponse.json({ bookmarked: true });
        }
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

// PATCH — 僅更新備註
export async function PATCH(request: Request) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        if (user.is_suspended) {
            return NextResponse.json({ message: "Account suspended" }, { status: 403 });
        }

        const body = await request.json().catch(() => ({}));
        const { userBookId, note } = body as { userBookId?: string; note?: string };

        if (!userBookId) {
            return NextResponse.json({ message: "Missing userBookId" }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();

        const { error } = await supabase
            .from("user_books")
            .update({ note })
            .eq("id", userBookId)
            .eq("user_id", user.id);

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
