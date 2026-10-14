import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { apiErrors as apiStr } from "@/lib/strings";

type Params = { params: Promise<{ id: string }> };

// POST /api/book-lists/[id]/toggle — 切換書單書籍歸屬
export async function POST(request: Request, { params }: Params) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }

        const { id: listId } = await params;
        const body = await request.json().catch(() => ({}));
        const { userBookId } = body as { userBookId?: string };

        if (!userBookId) {
            return NextResponse.json({ message: apiStr.missingField("userBookId") }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();

        // 確認書單屬於此使用者
        const { data: list, error: listError } = await supabase
            .from("user_book_lists")
            .select("id")
            .eq("id", listId)
            .eq("user_id", user.id)
            .maybeSingle();

        if (listError) {
            console.error(listError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }
        if (!list) {
            return NextResponse.json({ message: apiStr.notFound }, { status: 404 });
        }

        // 確認 user_book 屬於此使用者
        const { data: userBook, error: ubError } = await supabase
            .from("user_books")
            .select("id")
            .eq("id", userBookId)
            .eq("user_id", user.id)
            .maybeSingle();

        if (ubError) {
            console.error(ubError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }
        if (!userBook) {
            return NextResponse.json({ message: apiStr.bookmarkNotFound }, { status: 404 });
        }

        // 檢查是否已在書單中
        const { data: existing, error: checkError } = await supabase
            .from("user_book_list_items")
            .select("id")
            .eq("list_id", listId)
            .eq("user_book_id", userBookId)
            .maybeSingle();

        if (checkError) {
            console.error(checkError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        if (existing) {
            // 已在書單 → 移除
            const { error: deleteError } = await supabase
                .from("user_book_list_items")
                .delete()
                .eq("id", existing.id);

            if (deleteError) {
                console.error(deleteError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
            }

            return NextResponse.json({ inList: false });
        } else {
            // 不在書單 → 加入
            const { error: insertError } = await supabase
                .from("user_book_list_items")
                .insert({ list_id: listId, user_book_id: userBookId });

            if (insertError) {
                console.error(insertError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
            }

            return NextResponse.json({ inList: true });
        }
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
