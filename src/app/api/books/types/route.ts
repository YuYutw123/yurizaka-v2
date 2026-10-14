import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { apiErrors as apiStr } from "@/lib/strings";

export async function GET() {
    try {
        const supabase = getSupabaseAdmin();

        // 只查分類清單，不算 count（count 由 /api/books/types/counts 負責）
        const { data: typesData, error: typesError } = await supabase
            .from("types")
            .select("id, name, sort_order, columns")
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true });

        if (typesError) {
            console.error(typesError.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        const types = (typesData || []).map((t) => ({
            id: t.id,
            type: t.name,
            count: 0, // 由 /api/books/types/counts 補充
            sort_order: t.sort_order,
            columns: t.columns || null,
        }));

        const allTypes = (typesData || []).map((t) => ({
            id: t.id,
            name: t.name,
            sort_order: t.sort_order,
            columns: t.columns || null,
        }));

        return NextResponse.json({ types, allTypes });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (!user || (user.role !== "admin" && user.role !== "editor")) {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const { name, sort_order, columns } = await request.json();
        if (!name) {
            return NextResponse.json({ error: apiStr.missingField("name") }, { status: 400 });
        }

        const supabase = getSupabaseAdmin();
        const { data, error } = await supabase
            .from("types")
            .insert({
                name: name.trim(),
                sort_order: typeof sort_order === "number" ? sort_order : 0,
                columns: Array.isArray(columns) ? columns : null,
            })
            .select()
            .single();

        if (error) {
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        return NextResponse.json(data, { status: 201 });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
