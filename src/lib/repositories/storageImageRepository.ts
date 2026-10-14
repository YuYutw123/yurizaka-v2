import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { buildProxiedPublicUrl, getImageBucket } from "@/lib/storage";
import { articleIdFromPath } from "@/lib/storagePaths";
import type { ImageUsage, StorageFile, StorageImage } from "@/types/storage-image";

const LIST_PAGE_SIZE = 1000;

type StorageEntry = {
    name: string;
    id: string | null;
    created_at: string | null;
    metadata: { size?: number; mimetype?: string } | null;
};

function toStorageFile(bucket: string, path: string, entry: StorageEntry): StorageFile {
    const publicUrl = getSupabaseAdmin().storage.from(bucket).getPublicUrl(path).data.publicUrl;
    return {
        path,
        name: entry.name,
        size: entry.metadata?.size ?? 0,
        mimeType: entry.metadata?.mimetype ?? "",
        createdAt: entry.created_at,
        url: buildProxiedPublicUrl(publicUrl),
    };
}

/** 列出資料夾內的檔案；recursive 時連同子資料夾（Supabase 的 list 一次只列一層） */
async function listObjects(bucket: string, prefix: string, recursive: boolean): Promise<StorageFile[]> {
    const storage = getSupabaseAdmin().storage.from(bucket);
    const results: StorageFile[] = [];

    for (let offset = 0; ; offset += LIST_PAGE_SIZE) {
        const { data, error } = await storage.list(prefix, {
            limit: LIST_PAGE_SIZE,
            offset,
            sortBy: { column: "name", order: "asc" },
        });
        if (error) throw new Error(error.message);

        const entries = (data ?? []) as StorageEntry[];
        for (const entry of entries) {
            const path = prefix ? `${prefix}/${entry.name}` : entry.name;
            if (entry.id === null) {
                if (recursive) results.push(...(await listObjects(bucket, path, true)));
            } else if (entry.name !== ".emptyFolderPlaceholder") {
                results.push(toStorageFile(bucket, path, entry));
            }
        }
        if (entries.length < LIST_PAGE_SIZE) break;
    }

    return results;
}

/** 列出單一資料夾內的圖片（例如 articles/{id}），依上傳時間新到舊 */
export async function listFolderImages(folder: string): Promise<StorageFile[]> {
    const files = await listObjects(getImageBucket(), folder, false);
    return files.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

type ReferenceSource = { usage: ImageUsage; texts: (string | null)[] };

/** 收集文章（內文＋縮圖）、輪播、書籍中可能引用圖片的欄位，已刪除的資料也一併收集並標示 */
async function loadReferenceSources(bucket: string): Promise<ReferenceSource[]> {
    const supabase = getSupabaseAdmin();
    const bucketPattern = `%/${bucket}/%`;

    const [articles, carousels, books] = await Promise.all([
        supabase.from("articles").select("id, title, content, thunbnail, deleted_at"),
        supabase.from("carousels").select("id, title, image_url, deleted_at").like("image_url", bucketPattern),
        supabase.from("books").select("id, title, image_url, deleted_at").like("image_url", bucketPattern),
    ]);
    for (const res of [articles, carousels, books]) {
        if (res.error) throw new Error(res.error.message);
    }

    return [
        ...(articles.data ?? []).map((a) => ({
            usage: { type: "article" as const, id: a.id, title: a.title ?? "", href: `/dashboard/blog/${a.id}`, deleted: !!a.deleted_at },
            texts: [a.content, a.thunbnail],
        })),
        ...(carousels.data ?? []).map((c) => ({
            usage: { type: "carousel" as const, id: c.id, title: c.title ?? "", href: `/dashboard/carousels/${c.id}`, deleted: !!c.deleted_at },
            texts: [c.image_url],
        })),
        ...(books.data ?? []).map((b) => ({
            usage: { type: "book" as const, id: b.id, title: b.title ?? "", href: `/dashboard/books/${b.id}`, deleted: !!b.deleted_at },
            texts: [b.image_url],
        })),
    ];
}

/** 列出 bucket 內所有圖片，標示被哪些文章 / 輪播 / 書籍引用，以及 articles/{id}/ 所屬的文章 */
export async function listStorageImages(): Promise<{ bucket: string; images: StorageImage[] }> {
    const bucket = getImageBucket();
    const [files, sources] = await Promise.all([listObjects(bucket, "", true), loadReferenceSources(bucket)]);

    const articleById = new Map(
        sources.filter((s) => s.usage.type === "article").map((s) => [s.usage.id, s.usage] as const),
    );

    const images = files.map((file): StorageImage => {
        // 網址中的路徑可能被 encode，兩種寫法都比對
        const needles = Array.from(new Set([`/${bucket}/${file.path}`, `/${bucket}/${encodeURI(file.path)}`]));
        const usages = sources
            .filter((src) => src.texts.some((text) => text && needles.some((n) => text.includes(n))))
            .map((src) => src.usage)
            // 使用中的排前面
            .sort((a, b) => Number(a.deleted) - Number(b.deleted));

        const ownerId = articleIdFromPath(file.path);
        const owner = ownerId ? articleById.get(ownerId) : undefined;

        return {
            ...file,
            usages,
            ownerArticle: ownerId
                ? { id: ownerId, title: owner?.title ?? "", deleted: owner?.deleted ?? false, exists: !!owner }
                : null,
        };
    });

    images.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    return { bucket, images };
}

/** 從 Storage 永久刪除檔案，回傳實際被刪除的路徑 */
export async function deleteStorageImages(paths: string[]): Promise<string[]> {
    const { data, error } = await getSupabaseAdmin().storage.from(getImageBucket()).remove(paths);
    if (error) throw new Error(error.message);
    return (data ?? []).map((obj) => obj.name);
}
