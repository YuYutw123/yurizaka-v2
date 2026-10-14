import { NextResponse } from "next/server";
import { listArticles, createArticle } from "@/lib/repositories/articleRepository";
import { requireAuth } from "@/server/requireAuth";
import { writeAuditLog } from "@/lib/auditLogger";

import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import type { UserRole } from "@/types/user";
import { apiErrors as apiStr } from "@/lib/strings";

const secret = process.env.JWT_SECRET ?? "";

async function canViewDrafts() {
    try {
        const cookiesStore = await cookies();
        const token = cookiesStore.get("token")?.value;
        if (!token) return false;
        const decoded = jwt.verify(token, secret) as { role: UserRole };
        return decoded.role === "admin" || decoded.role === "editor" || decoded.role === "author" || decoded.role === "writer";
    } catch {
        return false;
    }
}

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const statusParam = searchParams.get("status");
        
        const showDrafts = await canViewDrafts();
        let status: "all" | "draft" | "published" = "published";
        
        if (showDrafts) {
            status = statusParam === "published" || statusParam === "draft" ? (statusParam as "published" | "draft") : "all";
        }

        const articles = await listArticles({ status });
        return NextResponse.json({ articles });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[GET /api/articles]", message);
        console.error(message);
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        const allowed = ["admin", "editor", "author", "writer"];
        if (!user || !allowed.includes(user.role)) {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }
        const payload = await request.json();
        // writer 自動帶入自己的 author_id
        if (user.role === "writer") {
            payload.author_id = user.id;
        }
        const article = await createArticle(payload);
        if (!article) {
            console.error("Failed to create article");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
        }
        await writeAuditLog(user.id, 'CREATE', 'articles', article.id, null, article);
        return NextResponse.json({ id: article.id }, { status: 201 });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[POST /api/articles]", message);
        if (message === "UNAUTHORIZED") {
            return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
        }
        console.error(message);
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}