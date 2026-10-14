import { NextResponse } from "next/server";
import { requireAuth } from "@/server/requireAuth";
import { canManageArticleImages } from "@/server/articleImageAccess";
import { writeAuditLog } from "@/lib/auditLogger";
import { STORAGE_TARGET_TYPE } from "@/lib/auditTargets";
import { deleteStorageImages, listFolderImages } from "@/lib/repositories/storageImageRepository";
import { getImageBucket } from "@/lib/storage";
import { articleFolder, isUuid } from "@/lib/storagePaths";
import { apiErrors as apiStr } from "@/lib/strings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

async function authorize(articleId: string) {
    if (!isUuid(articleId)) return { error: NextResponse.json({ message: apiStr.notFound }, { status: 404 }) };
    try {
        const user = await requireAuth();
        if (!(await canManageArticleImages(user, articleId))) {
            return { error: NextResponse.json({ message: apiStr.forbidden }, { status: 403 }) };
        }
        return { user };
    } catch {
        return { error: NextResponse.json({ message: apiStr.unauthorized }, { status: 401 }) };
    }
}

// GET /api/articles/[id]/images — 列出 articles/{id}/ 資料夾內的圖片
export async function GET(_req: Request, { params }: Params) {
    const { id } = await params;
    const auth = await authorize(id);
    if (auth.error) return auth.error;

    try {
        return NextResponse.json({ images: await listFolderImages(articleFolder(id)) });
    } catch (err) {
        console.error("[GET /api/articles/[id]/images]", err);
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}

// DELETE /api/articles/[id]/images — 永久刪除一張圖片 { path }
// 一般作者只能刪本文章資料夾內的檔案；admin / editor 可刪除本文引用的舊路徑圖片
export async function DELETE(request: Request, { params }: Params) {
    const { id } = await params;
    const auth = await authorize(id);
    if (auth.error) return auth.error;

    const { path } = (await request.json().catch(() => ({}))) as { path?: unknown };
    if (typeof path !== "string" || !path || path.includes("..")) {
        return NextResponse.json({ message: apiStr.invalidImagePaths }, { status: 400 });
    }
    const inArticleFolder = path.startsWith(`${articleFolder(id)}/`);
    if (!inArticleFolder && !["admin", "editor"].includes(auth.user.role)) {
        return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
    }

    try {
        const deleted = await deleteStorageImages([path]);
        if (deleted.length > 0) {
            await writeAuditLog(auth.user.id, "DELETE", STORAGE_TARGET_TYPE, path, { bucket: getImageBucket(), path, articleId: id }, null);
        }
        return NextResponse.json({ deleted });
    } catch (err) {
        console.error("[DELETE /api/articles/[id]/images]", err);
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
