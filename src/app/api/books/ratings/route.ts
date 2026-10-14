/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { apiErrors as apiStr, apiFallbacks as apiFb } from "@/lib/strings";

export async function GET(request: Request) {
    try {
        const url = new URL(request.url);
        const bookId = url.searchParams.get("bookId");
        if (!bookId) {
            return NextResponse.json({ error: apiStr.missingField("bookId") }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();
        const { data, error } = await supabase
            .from("book_ratings")
            .select("id, rating, comment, created_at, user_id, users(username, email)")
            .eq("book_id", bookId)
            .is("deleted_at", null)
            .order("created_at", { ascending: false });

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        const ratings = (data ?? []).map((row) => {
            const userObj = (row as any).users;
            const displayName = userObj?.username || userObj?.email || apiFb.user;
            return {
                id: row.id,
                rating: row.rating,
                comment: row.comment,
                createdAt: row.created_at,
                userId: row.user_id,
                displayName,
            };
        });

        return NextResponse.json(ratings);
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }
        if (user.is_suspended) {
            return NextResponse.json({ message: apiStr.accountSuspended }, { status: 403 });
        }

        const { bookId, rating, comment } = await request.json();
        if (!bookId || typeof rating !== "number") {
            return NextResponse.json({ message: apiStr.missingField("bookId, rating") }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();
        const { data, error } = await supabase
            .from("book_ratings")
            .upsert({
                book_id: bookId,
                user_id: user.id,
                rating,
                comment: comment?.trim() || null,
                updated_at: new Date().toISOString(),
                deleted_at: null,
            }, {
                onConflict: "book_id,user_id",
            })
            .select()
            .single();

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        await refreshBookRatingCache(supabase, bookId);

        return NextResponse.json(data);
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const user = await requireAuth();
        if (!user?.id) {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }
        if (user.is_suspended) {
            return NextResponse.json({ message: apiStr.accountSuspended }, { status: 403 });
        }

        const url = new URL(request.url);
        const bookId = url.searchParams.get("bookId");
        if (!bookId) {
            return NextResponse.json({ error: apiStr.missingField("bookId") }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();
        const { error } = await supabase
            .from("book_ratings")
            .update({ deleted_at: new Date().toISOString() })
            .eq("book_id", bookId)
            .eq("user_id", user.id);

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        await refreshBookRatingCache(supabase, bookId);

        return NextResponse.json({ ok: true });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

async function refreshBookRatingCache(supabase: any, bookId: string) {
    const { data: allRatings, error: fetchError } = await supabase
        .from("book_ratings")
        .select("rating")
        .eq("book_id", bookId)
        .is("deleted_at", null);

    if (fetchError) {
        console.error("Failed to fetch ratings for cache refresh", fetchError);
        return;
    }

    const totalCount = allRatings?.length || 0;
    const count = allRatings?.filter((r: { rating: number }) => r.rating === 1).length || 0;
    const avg = totalCount > 0 ? Number((count / totalCount).toFixed(2)) : 0;

    const { error: updateError } = await supabase
        .from("books")
        .update({
            rating_avg: avg,
            rating_count: count
        })
        .eq("id", bookId);

    if (updateError) {
        console.error("Failed to update books rating cache", updateError);
    }
}
