import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { apiErrors as apiStr } from "@/lib/strings";

// GET /api/book-lists — 取得登入使用者的所有書單（含書籍數量）
export async function GET() {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }

        const supabase = getSupabaseAdmin();

        const { data, error } = await supabase
            .from("user_book_lists")
            .select("id, name, description, is_public, share_token, created_at, updated_at")
            .eq("user_id", user.id)
            .order("created_at", { ascending: true });

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        // 透過 junction table 計算每個書單的書籍數量
        const listIds = (data ?? []).map((l) => l.id);
        const countMap: Record<string, number> = {};

        if (listIds.length > 0) {
            const { data: counts, error: countError } = await supabase
                .from("user_book_list_items")
                .select("list_id")
                .in("list_id", listIds);

            if (!countError && counts) {
                for (const row of counts) {
                    countMap[row.list_id] = (countMap[row.list_id] ?? 0) + 1;
                }
            }
        }

        const lists = (data ?? []).map((l) => ({
            ...l,
            // 用 share_token 前 8 碼作為短連結 slug（不依賴額外欄位）
            share_slug: l.share_token.substring(0, 8).toUpperCase(),
            book_count: countMap[l.id] ?? 0,
        }));

        return NextResponse.json(lists);
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

// POST /api/book-lists — 建立新書單
export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }

        const body = await request.json().catch(() => ({}));
        const { name, description } = body as { name?: string; description?: string };

        if (!name?.trim()) {
            return NextResponse.json({ message: apiStr.booklistNameRequired }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();

        const { data, error } = await supabase
            .from("user_book_lists")
            .insert({
                user_id: user.id,
                name: name.trim(),
                description: description?.trim() ?? null,
            })
            .select("id, name, description, is_public, share_token, created_at, updated_at")
            .single();

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        return NextResponse.json({
            ...data,
            share_slug: data.share_token.substring(0, 8).toUpperCase(),
            book_count: 0,
        }, { status: 201 });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
