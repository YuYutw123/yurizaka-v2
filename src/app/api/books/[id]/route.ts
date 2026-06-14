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
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        if (data) {
            data.types = data.book_types?.map((bt: any) => bt.types).filter(Boolean) || [];
            delete data.book_types;
        }

        return NextResponse.json(data);
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return NextResponse.json({ error: message }, { status: 500 });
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
        delete payload.types;
        
        // Extract relations
        const relations = Array.isArray(payload.book_relations) ? payload.book_relations : [];
        delete payload.book_relations;
        delete payload.related_isbns;

        // Remove id and timestamps from payload to avoid overriding
        delete payload.id;
        delete payload.created_at;
        payload.updated_at = new Date().toISOString();

        const supabase = getSupabaseAdmin();

        // Fetch before data for audit log
        const { data: beforeData } = await supabase
            .from("books")
            .select("*")
            .eq("id", id)
            .single();

        const { data, error } = await supabase
            .from("books")
            .update(payload)
            .eq("id", id)
            .select()
            .single();

        if (error) {
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        if (data) {
            await syncBookTypes(supabase, data.id, types);
            const { syncBookRelations } = await import('@/lib/typesHelper');
            await syncBookRelations(supabase, data.id, relations);
            await writeAuditLog(user.id, 'UPDATE', 'books', data.id, beforeData, data);
        }

        return NextResponse.json(data);
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return NextResponse.json({ error: message }, { status: 500 });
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
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        if (beforeData) {
            await writeAuditLog(user.id, 'DELETE', 'books', id, beforeData, null);
        }

        return NextResponse.json({ success: true });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return NextResponse.json({ error: message }, { status: 500 });
    }
}
