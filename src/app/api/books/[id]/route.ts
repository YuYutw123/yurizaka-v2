/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { syncBookTypes } from "@/lib/typesHelper";
import { writeAuditLog } from "@/lib/auditLogger";

export async function GET(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const supabase = getSupabaseAdmin();
        const { data, error } = await supabase
            .from("books")
            .select("*, book_types(types(id, name))")
            .eq("id", id)
            .is("deleted_at", null)
            .single();

        if (error) {
            if (error.code === "PGRST116") {
                return NextResponse.json({ error: "Book not found" }, { status: 404 });
            }
            console.error(error.message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
        }

        if (data) {
            data.types = data.book_types?.map((bt: any) => bt.types).filter(Boolean) || [];
            delete data.book_types;
        }

        return NextResponse.json(data);
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
export async function PUT(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await requireAuth();
        if (!user || (user.role !== "admin" && user.role !== "editor")) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const { id } = await params;
        const payload = await request.json();

        // Extract types
        const types = Array.isArray(payload.types) ? payload.types : [];

        // Handle series relation
        let series_id = null;
        if (payload.series_name?.trim()) {
            const seriesName = payload.series_name.trim();
            const supabase = getSupabaseAdmin();
            const { data: existingSeries } = await supabase
                .from("series")
                .select("id")
                .eq("name", seriesName)
                .single();

            if (existingSeries) {
                series_id = existingSeries.id;
            } else {
                const { data: newSeries } = await supabase
                    .from("series")
                    .insert({ name: seriesName })
                    .select("id")
                    .single();
                if (newSeries) {
                    series_id = newSeries.id;
                }
            }
        }

        // [Security] Whitelist allowed fields to prevent mass assignment.
        // Explicitly excludes id, created_at, deleted_at, rating_avg, rating_count, etc.
        const bookData = {
            title: payload.title ?? null,
            author: payload.author ?? null,
            publisher: payload.publisher ?? null,
            isbn: payload.isbn?.trim() || null,
            image_url: payload.image_url ?? null,
            description: payload.description ?? null,
            comment: payload.comment ?? null,
            publish_date: payload.publish_date ?? null,
            publish_place: payload.publish_place ?? null,
            language: payload.language ?? null,
            edition: payload.edition ?? null,
            binding: payload.binding ?? null,
            rating: payload.rating ?? null,
            status: payload.status ?? undefined,
            alt_titles: payload.alt_titles ?? null,
            series_name: payload.series_name ?? null,
            series_comment: payload.series_comment ?? null,
            series_id: series_id,
            updated_at: new Date().toISOString(),
        };

        const supabase = getSupabaseAdmin();

        // Fetch before data for audit log
        const { data: beforeData } = await supabase
            .from("books")
            .select("*")
            .eq("id", id)
            .single();

        const { data, error } = await supabase
            .from("books")
            .update(bookData)
            .eq("id", id)
            .select()
            .single();

        if (error) {
            console.error(error.message);
            if (error.code === '23505') {
                return NextResponse.json({ error: "ISBN already exists in the database" }, { status: 409 });
            }
            return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
        }

        if (data) {
            await syncBookTypes(supabase, data.id, types);
            await writeAuditLog(user.id, 'UPDATE', 'books', data.id, beforeData, data);
        }

        return NextResponse.json(data);
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}

export async function DELETE(
    request: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await requireAuth();
        if (!user || (user.role !== "admin" && user.role !== "editor")) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }

        const { id } = await params;
        const supabase = getSupabaseAdmin();

        // Fetch before data for audit log
        const { data: beforeData } = await supabase
            .from("books")
            .select("*")
            .eq("id", id)
            .single();

        // Soft delete
        const { error } = await supabase
            .from("books")
            .update({ deleted_at: new Date().toISOString() })
            .eq("id", id);

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
        }

        if (beforeData) {
            await writeAuditLog(user.id, 'DELETE', 'books', id, beforeData, null);
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
