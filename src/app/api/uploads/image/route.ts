import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors as apiStr } from "@/lib/strings";
import { buildProxiedPublicUrl, getImageBucket } from "@/lib/storage";
import { buildUploadFolder, isUploadScope, isUuid, type UploadScope } from "@/lib/storagePaths";
import { canManageArticleImages } from "@/server/articleImageAccess";
import { MAX_IMAGE_BYTES, detectImageType } from "@/lib/imageSignature";

export const runtime = "nodejs";

function sanitizeFileName(name: string) {
    const base = name.replace(/\\/g, "/").split("/").pop() || "image";
    return base
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9._-]/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 120);
}

export async function POST(request: Request) {
    let user: Awaited<ReturnType<typeof requireAuth>>;
    try {
        user = await requireAuth();
    } catch {
        return NextResponse.json({ message: apiStr.unauthorized }, { status: 401 });
    }

    const bucket = getImageBucket();

    const formData = await request.formData().catch(() => null);
    if (!formData) {
        return NextResponse.json({ message: apiStr.invalidFormData }, { status: 400 });
    }

    const file = formData.get("file");
    if (!(file instanceof File)) {
        return NextResponse.json({ message: apiStr.missingField("file") }, { status: 400 });
    }

    // 依用途分資料夾：文章圖片放 articles/{articleId}/，其餘依用途與年月分類
    const scopeField = formData.get("scope");
    const scope: UploadScope = isUploadScope(scopeField) ? scopeField : "misc";
    const ownerId = formData.get("ownerId");
    if (scope === "articles") {
        if (!isUuid(ownerId)) {
            return NextResponse.json({ message: apiStr.missingField("ownerId") }, { status: 400 });
        }
        if (!(await canManageArticleImages(user, ownerId))) {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }
    } else if (!["admin", "editor", "author"].includes(user.role)) {
        return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
    }

    if (file.size > MAX_IMAGE_BYTES) {
        return NextResponse.json({ message: apiStr.fileTooLarge }, { status: 413 });
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    // 以檔案內容（magic number）判斷格式；Content-Type 與副檔名都用偵測結果，不採用使用者提供的
    const detected = detectImageType(bytes);
    if (!detected) {
        return NextResponse.json({ message: apiStr.onlyImages }, { status: 400 });
    }

    const safeName = `${sanitizeFileName(file.name || "image").replace(/\.[^.]*$/, "") || "image"}.${detected.ext}`;
    const objectPath = `${buildUploadFolder(scope, isUuid(ownerId) ? ownerId : null)}/${crypto.randomUUID()}-${safeName}`;

    const supabase = getSupabaseAdmin();
    const contentType = detected.mime;

    const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(objectPath, bytes, {
            contentType,
            upsert: false,
        });

    if (uploadError) {
        console.error(uploadError.message || "Upload failed");
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(objectPath);
    const originUrl = data.publicUrl;
    const url = buildProxiedPublicUrl(originUrl);

    return NextResponse.json({ url, originUrl, path: objectPath, bucket }, { status: 201 });
}
