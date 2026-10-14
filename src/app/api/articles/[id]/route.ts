import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { deleteArticle, getArticle, updateArticle } from "@/lib/repositories/articleRepository";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { writeAuditLog } from "@/lib/auditLogger";

import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { UserRole } from "@/types/user";
import { apiErrors as apiStr } from "@/lib/strings";

type ParamsPromise = Promise<{ id: string }>;

const secret = process.env.JWT_SECRET ?? "";

async function getTokenUser() {
    try {
        const cookiesStore = await cookies();
        const token = cookiesStore.get("token")?.value;
        if (!token) return null;
        return jwt.verify(token, secret) as { id: string; role: UserRole };
    } catch {
        return null;
    }
}

export async function GET(_req: Request, { params }: { params: ParamsPromise }) {
    try {
        const { id } = await params;
        const article = await getArticle(id);
        if (!article) return NextResponse.json({ message: apiStr.notFound }, { status: 404 });

        const tokenUser = await getTokenUser();
        const canViewDrafts = tokenUser &&
            (tokenUser.role === "admin" || tokenUser.role === "editor" ||
             tokenUser.role === "author" || tokenUser.role === "writer");

        if (article.status === "draft" && !canViewDrafts) {
            return NextResponse.json({ message: apiStr.notFound }, { status: 404 });
        }

        // writer 只能看自己的草稿
        if (article.status === "draft" && tokenUser?.role === "writer" && article.authorId !== tokenUser.id) {
            return NextResponse.json({ message: apiStr.notFound }, { status: 404 });
        }

        return NextResponse.json({ article });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[GET /api/articles/[id]]", message);
        console.error(message);
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}

export async function PUT(request: Request, { params }: { params: ParamsPromise }) {
    try {
        const user = await requireAuth();
        const allowed = ["admin", "editor", "author", "writer"];
        if (!user || !allowed.includes(user.role)) {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }
        const { id } = await params;

        // writer 只能編輯自己的文章
        if (user.role === "writer") {
            const existing = await getArticle(id);
            if (!existing) return NextResponse.json({ message: apiStr.notFound }, { status: 404 });
            if (existing.authorId !== user.id) {
                return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
            }
        }

        const payload = await request.json();

        const supabase = getSupabaseAdmin();
        const { data: beforeData } = await supabase.from("articles").select("*").eq("id", id).single();

        const article = await updateArticle(id, payload);
        if (!article) return NextResponse.json({ message: apiStr.notFound }, { status: 404 });

        if (beforeData) {
            const { data: afterData } = await supabase.from("articles").select("*").eq("id", id).single();
            await writeAuditLog(user.id, 'UPDATE', 'articles', id, beforeData, afterData);
        }

        return NextResponse.json({ article });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[PUT /api/articles/[id]]", message);
        if (message === "UNAUTHORIZED") {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }
        console.error(message);
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}

export async function DELETE(_: Request, { params }: { params: ParamsPromise }) {
    try {
        const user = await requireAuth();
        // writer 不允許刪除文章
        if (!user || (user.role !== "admin" && user.role !== "editor" && user.role !== "author")) {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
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
            : NextResponse.json({ message: apiStr.articleNotFound }, { status: 404 });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[DELETE /api/articles/[id]]", message);
        if (message === "UNAUTHORIZED") {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }
        console.error(message);
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}