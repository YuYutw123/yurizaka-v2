/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { apiErrors as apiStr } from "@/lib/strings";

type Params = { params: Promise<{ id: string }> };

// PATCH /api/book-lists/[id] — 更新書單（name, description, is_public）
export async function PATCH(request: Request, { params }: Params) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }

        const { id } = await params;
        const body = await request.json().catch(() => ({}));
        const { name, description, is_public } = body as {
            name?: string;
            description?: string;
            is_public?: boolean;
        };

        const supabase = getSupabaseAdmin();

        // 確認此書單屬於此使用者
        const { data: existing, error: checkError } = await supabase
            .from("user_book_lists")
            .select("id")
            .eq("id", id)
            .eq("user_id", user.id)
            .maybeSingle();

        if (checkError) {
            console.error(checkError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }
        if (!existing) {
            return NextResponse.json({ message: apiStr.notFound }, { status: 404 });
        }

        const updates: any = {};
        if (name !== undefined) updates.name = name.trim();
        if (description !== undefined) updates.description = description?.trim() ?? null;
        if (is_public !== undefined) updates.is_public = is_public;

        const { data, error } = await supabase
            .from("user_book_lists")
            .update(updates)
            .eq("id", id)
            .select("id, name, description, is_public, share_token, created_at, updated_at")
            .single();

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        return NextResponse.json({
            ...data,
            share_slug: (data as any).share_token.substring(0, 8).toUpperCase(),
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

// DELETE /api/book-lists/[id] — 刪除書單（關聯書籍的 list_id 設為 null）
export async function DELETE(_request: Request, { params }: Params) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }

        const { id } = await params;
        const supabase = getSupabaseAdmin();

        // 確認此書單屬於此使用者
        const { data: existing, error: checkError } = await supabase
            .from("user_book_lists")
            .select("id")
            .eq("id", id)
            .eq("user_id", user.id)
            .maybeSingle();

        if (checkError) {
            console.error(checkError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }
        if (!existing) {
            return NextResponse.json({ message: apiStr.notFound }, { status: 404 });
        }

        // 先手動刪除 user_book_list_items 的關聯內容，避免無法刪除
        const { error: itemsError } = await supabase
            .from("user_book_list_items")
            .delete()
            .eq("list_id", id);

        if (itemsError) {
            console.error(itemsError.message);
            return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        const { error } = await supabase
            .from("user_book_lists")
            .delete()
            .eq("id", id);

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
