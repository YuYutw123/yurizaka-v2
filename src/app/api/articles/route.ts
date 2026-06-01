import { NextResponse } from "next/server";
import { listArticles, createArticle } from "@/lib/repositories/articleRepository";
import { requireAuth } from "@/server/requireAuth";
import { writeAuditLog } from "@/lib/auditLogger";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);
        const statusParam = searchParams.get("status");
        const status: "all" | "draft" | "published" =
            statusParam === "published" || statusParam === "draft" ? (statusParam as "published" | "draft") : "all";
        const articles = await listArticles({ status });
        return NextResponse.json({ articles });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[GET /api/articles]", message);
        return NextResponse.json({ message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (!user || (user.role !== "admin" && user.role !== "editor" && user.role !== "author")) {
            return NextResponse.json({ message: "Forbidden" }, { status: 403 });
        }
        const payload = await request.json();
        const article = await createArticle(payload);
        if (!article) {
            return NextResponse.json({ message: "Failed to create article" }, { status: 500 });
        }
        await writeAuditLog(user.id, 'CREATE', 'articles', article.id, null, article);
        return NextResponse.json({ id: article.id }, { status: 201 });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[POST /api/articles]", message);
        if (message === "UNAUTHORIZED") {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        return NextResponse.json({ message }, { status: 500 });
    }
}