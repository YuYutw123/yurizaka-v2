import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";

export async function GET(request: Request) {
    const url = new URL(request.url);
    const articleId = url.searchParams.get("articleId");
    if (!articleId) {
        return NextResponse.json([], { status: 200 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("comments")
        .select("id, content, created_at, user_id, users(username, email)")
        .eq("article_id", articleId)
        .order("created_at", { ascending: false });

    if (error) {
        console.error(error.message);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }

    const normalized = (data ?? []).map((row) => {
        const user = (row as { users?: { username?: string | null; email?: string | null } }).users;
        const displayName = user?.username || user?.email || "使用者";
        return {
            id: (row as { id: string }).id,
            content: (row as { content: string }).content,
            createdAt: (row as { created_at: string }).created_at,
            userId: (row as { user_id: string }).user_id,
            displayName,
        };
    });

    return NextResponse.json(normalized);
}

export async function POST(request: Request) {
    const user = await requireAuth();
    if (!user?.id) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    if (user.is_suspended) {
        return NextResponse.json({ message: "Account suspended" }, { status: 403 });
    }

    const payload = await request.json().catch(() => null);
    const articleId = payload?.articleId as string | undefined;
    const content = payload?.content as string | undefined;

    if (!articleId || !content || !content.trim()) {
        return NextResponse.json({ message: "Missing content" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Check if the user has already commented on this article
    const { data: existing, error: checkError } = await supabase
        .from("comments")
        .select("id")
        .eq("article_id", articleId)
        .eq("user_id", user.id)
        .maybeSingle();

    if (checkError) {
        console.error(checkError.message);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }
    if (existing) {
        return NextResponse.json({ message: "您已在此文章留下過留言" }, { status: 400 });
    }

    const { data, error } = await supabase
        .from("comments")
        .insert({
            article_id: articleId,
            user_id: user.id,
            content: content.trim(),
        })
        .select("id, content, created_at, user_id")
        .single();

    if (error || !data) {
        console.error(error?.message || "Failed to save");
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }

    return NextResponse.json({
        comment: {
            id: data.id,
            content: data.content,
            createdAt: data.created_at,
            userId: data.user_id,
            displayName: "你",
        },
    });
}

export async function PUT(request: Request) {
    const user = await requireAuth();
    if (!user?.id) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    if (user.is_suspended) {
        return NextResponse.json({ message: "Account suspended" }, { status: 403 });
    }

    const payload = await request.json().catch(() => null);
    const commentId = payload?.commentId as string | undefined;
    const content = payload?.content as string | undefined;

    if (!commentId || !content || !content.trim()) {
        return NextResponse.json({ message: "Missing content" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("comments")
        .update({ content: content.trim() })
        .eq("id", commentId)
        .eq("user_id", user.id)
        .select("id, content, created_at, user_id")
        .single();

    if (error || !data) {
        console.error(error?.message || "Failed to update");
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }

    return NextResponse.json({
        comment: {
            id: data.id,
            content: data.content,
            createdAt: data.created_at,
            userId: data.user_id,
            displayName: "你",
        },
    });
}

export async function DELETE(request: Request) {
    const user = await requireAuth();
    if (!user?.id) {
        return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    if (user.is_suspended) {
        return NextResponse.json({ message: "Account suspended" }, { status: 403 });
    }

    const url = new URL(request.url);
    const commentId = url.searchParams.get("commentId");

    if (!commentId) {
        return NextResponse.json({ message: "Missing commentId" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
        .from("comments")
        .delete()
        .eq("id", commentId)
        .eq("user_id", user.id);

    if (error) {
        console.error(error.message);
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }

    return NextResponse.json({ message: "Deleted successfully" });
}
