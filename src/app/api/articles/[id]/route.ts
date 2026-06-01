import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { deleteArticle, getArticle, updateArticle } from "@/lib/repositories/articleRepository";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { writeAuditLog } from "@/lib/auditLogger";

type ParamsPromise = Promise<{ id: string }>;

export async function GET(_req: Request, { params }: { params: ParamsPromise }) {
    try {
        const { id } = await params;
        const article = await getArticle(id);
        if (!article) return NextResponse.json({ message: "Not found" }, { status: 404 });
        return NextResponse.json({ article });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[GET /api/articles/[id]]", message);
        return NextResponse.json({ message }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: { params: ParamsPromise }) {
    try {
        const user = await requireAuth();
        if (!user || (user.role !== "admin" && user.role !== "editor" && user.role !== "author")) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }
        const { id } = await params;
        const payload = await request.json();
        
        const supabase = getSupabaseAdmin();
        const { data: beforeData } = await supabase.from("articles").select("*").eq("id", id).single();

        const article = await updateArticle(id, payload);
        if (!article) return NextResponse.json({ message: "Not found" }, { status: 404 });

        if (beforeData) {
            const { data: afterData } = await supabase.from("articles").select("*").eq("id", id).single();
            await writeAuditLog(user.id, 'UPDATE', 'articles', id, beforeData, afterData);
        }

        return NextResponse.json({ article });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[PUT /api/articles/[id]]", message);
        if (message === "UNAUTHORIZED") {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        return NextResponse.json({ message }, { status: 500 });
    }
}

export async function DELETE(_: Request, { params }: { params: ParamsPromise }) {
    try {
        const user = await requireAuth();
        if (!user || (user.role !== "admin" && user.role !== "editor" && user.role !== "author")) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }
        const { id } = await params;

        const supabase = getSupabaseAdmin();
        const { data: beforeData } = await supabase.from("articles").select("*").eq("id", id).single();

        const ok = await deleteArticle(id);

        if (ok && beforeData) {
            await writeAuditLog(user.id, 'DELETE', 'articles', id, beforeData, null);
        }

        return ok
            ? NextResponse.json({ ok: true })
            : NextResponse.json({ message: "Article not found" }, { status: 404 });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[DELETE /api/articles/[id]]", message);
        if (message === "UNAUTHORIZED") {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        return NextResponse.json({ message }, { status: 500 });
    }
}