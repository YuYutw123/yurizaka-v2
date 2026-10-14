import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { writeAuditLog } from "@/lib/auditLogger";
import { STORAGE_TARGET_TYPE } from "@/lib/auditTargets";
import { deleteStorageImages, listStorageImages } from "@/lib/repositories/storageImageRepository";
import { getImageBucket } from "@/lib/storage";
import { apiErrors as apiStr } from "@/lib/strings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_DELETE = 100;

async function requireAdmin() {
    try {
        const user = await requireAuth();
        if (user.role !== "admin") return { error: NextResponse.json({ message: apiStr.forbidden }, { status: 403 }) };
        return { user };
    } catch {
        return { error: NextResponse.json({ message: apiStr.unauthorized }, { status: 401 }) };
    }
}

// GET /api/admin/images — 列出 Storage 所有圖片與引用狀態
export async function GET() {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    try {
        return NextResponse.json(await listStorageImages());
    } catch (err) {
        console.error("[GET /api/admin/images]", err);
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}

// DELETE /api/admin/images — 從 Storage 永久刪除圖片 { paths: string[] }
export async function DELETE(request: Request) {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const body = await request.json().catch(() => ({}));
    const rawPaths: unknown = body?.paths;
    const paths = Array.isArray(rawPaths)
        ? Array.from(new Set(rawPaths.filter((p): p is string => typeof p === "string" && p.length > 0 && !p.includes(".."))))
        : [];
    if (paths.length === 0 || paths.length > MAX_DELETE) {
        return NextResponse.json({ message: apiStr.invalidImagePaths }, { status: 400 });
    }

    try {
        // 刪除前記錄當下的引用狀態，寫入稽核日誌
        const { images } = await listStorageImages();
        const byPath = new Map(images.map((img) => [img.path, img]));

        const deleted = await deleteStorageImages(paths);
        const bucket = getImageBucket();

        await Promise.all(
            deleted.map((path) => {
                const img = byPath.get(path);
                return writeAuditLog(
                    auth.user.id,
                    "DELETE",
                    STORAGE_TARGET_TYPE,
                    path,
                    { bucket, path, size: img?.size ?? null, mime_type: img?.mimeType ?? null, url: img?.url ?? null, usages: img?.usages ?? [] },
                    null,
                );
            }),
        );

        return NextResponse.json({ deleted });
    } catch (err) {
        console.error("[DELETE /api/admin/images]", err);
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
