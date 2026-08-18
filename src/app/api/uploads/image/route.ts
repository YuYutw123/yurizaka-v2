import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export const runtime = "nodejs";

function buildProxiedPublicUrl(publicUrl: string) {
    const proxyBase =
        process.env.IMAGE_PROXY_BASE_URL?.trim() ||
        process.env.NEXT_PUBLIC_IMAGE_PROXY_BASE_URL?.trim();
    if (!proxyBase) return publicUrl;

    try {
        const proxy = new URL(proxyBase);
        const original = new URL(publicUrl);
        const proxyPathBase = proxy.pathname.replace(/\/$/, "");
        const originalPath = original.pathname;

        return `${proxy.origin}${proxyPathBase}${originalPath}${original.search}`;
    } catch {
        return publicUrl;
    }
}

function sanitizeFileName(name: string) {
    const base = name.replace(/\\/g, "/").split("/").pop() || "image";
    return base
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9._-]/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 120);
}

function toPathSegment(n: number) {
    return String(n).padStart(2, "0");
}

export async function POST(request: Request) {
    let user: { id: string; role: string } | null = null;
    try {
        user = (await requireAuth()) as unknown as { id: string; role: string };
    } catch (err) {
        const msg = err instanceof Error ? (err instanceof Error ? err.message : String(err)) : "UNAUTHORIZED";
        if (msg === "UNAUTHORIZED") {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }
        console.error("Auth error");
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }

    if (!user || (user.role !== "admin" && user.role !== "editor" && user.role !== "author")) {
        return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "article_images";

    const formData = await request.formData().catch(() => null);
    if (!formData) {
        return NextResponse.json({ message: "Invalid form data" }, { status: 400 });
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
        return NextResponse.json({ message: "Missing file" }, { status: 400 });
    }

    const contentType = file.type || "application/octet-stream";
    if (!contentType.startsWith("image/")) {
        return NextResponse.json({ message: "Only image uploads are supported" }, { status: 400 });
    }

    const maxBytes = 10 * 1024 * 1024; // 10MB
    if (file.size > maxBytes) {
        return NextResponse.json({ message: "File too large (max 10MB)" }, { status: 413 });
    }

    const now = new Date();
    const yyyy = String(now.getFullYear());
    const mm = toPathSegment(now.getMonth() + 1);

    const safeName = sanitizeFileName(file.name || "image");
    const id = crypto.randomUUID();
    const objectPath = `posts/${yyyy}/${mm}/${id}-${safeName}`;

    const supabase = getSupabaseAdmin();
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(objectPath, bytes, {
            contentType,
            upsert: false,
        });

    if (uploadError) {
        console.error(uploadError.message || "Upload failed");
        return NextResponse.json({ message: "Internal Server Error" }, { status: 500 });
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
    const originUrl = data.publicUrl;
    const url = buildProxiedPublicUrl(originUrl);

    return NextResponse.json({ url, originUrl, path: objectPath, bucket }, { status: 201 });
}
