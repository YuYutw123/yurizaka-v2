/**
 * Supabase Storage 的資料夾規則（前後端共用）
 *
 *   articles/{articleId}/{uuid}-{檔名}   文章內文與縮圖
 *   carousels/{yyyy}/{mm}/{uuid}-{檔名}  輪播圖
 *   books/{yyyy}/{mm}/{uuid}-{檔名}      書籍封面
 *   misc/{yyyy}/{mm}/{uuid}-{檔名}       其他
 *   posts/{yyyy}/{mm}/…                  舊版上傳（未分類，僅保留）
 */
export const UPLOAD_SCOPES = ["articles", "carousels", "books", "misc"] as const;
export type UploadScope = (typeof UPLOAD_SCOPES)[number];

/** 圖片管理頁的資料夾篩選（含舊版 posts） */
export const STORAGE_TOP_FOLDERS = ["articles", "carousels", "books", "misc", "posts"] as const;
export type StorageTopFolder = (typeof STORAGE_TOP_FOLDERS)[number];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
    return typeof value === "string" && UUID_RE.test(value);
}

export function isUploadScope(value: unknown): value is UploadScope {
    return typeof value === "string" && (UPLOAD_SCOPES as readonly string[]).includes(value);
}

export function articleFolder(articleId: string): string {
    return `articles/${articleId}`;
}

/** 依用途決定上傳的資料夾；文章必須帶 articleId */
export function buildUploadFolder(scope: UploadScope, ownerId?: string | null, now = new Date()): string {
    if (scope === "articles" && ownerId && isUuid(ownerId)) return articleFolder(ownerId);
    const yyyy = String(now.getFullYear());
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    return `${scope === "articles" ? "misc" : scope}/${yyyy}/${mm}`;
}

/** 從路徑取出所屬文章 id（articles/{id}/…） */
export function articleIdFromPath(path: string): string | null {
    const [top, id] = path.split("/");
    return top === "articles" && isUuid(id) ? id : null;
}

export function topFolderOf(path: string): string {
    return path.split("/")[0] ?? "";
}

/**
 * 解析 Supabase Storage 公開網址（含 img.yurizaka.com 代理網址），
 * 取得 bucket 與物件路徑；非 Storage 網址回傳 null。
 */
export function parseStorageObjectUrl(url: string): { bucket: string; path: string } | null {
    const match = url.match(/\/storage\/v1\/object\/public\/([^/]+)\/([^?#)\s"']+)/);
    if (!match) return null;
    try {
        return { bucket: match[1], path: decodeURI(match[2]) };
    } catch {
        return { bucket: match[1], path: match[2] };
    }
}

/** 擷取 Markdown / HTML 內容中所有圖片網址（![](url) 與 <img src>） */
export function extractImageUrls(content: string): string[] {
    const urls = new Set<string>();
    for (const m of content.matchAll(/!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g)) urls.add(m[1]);
    for (const m of content.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)) urls.add(m[1]);
    return [...urls];
}

/** 從內容中移除引用某網址的圖片語法 */
export function removeImageFromContent(content: string, url: string): string {
    const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return content
        .replace(new RegExp(`!\\[[^\\]]*\\]\\(\\s*<?${escaped}>?(?:\\s+"[^"]*")?\\s*\\)\\n?`, "g"), "")
        .replace(new RegExp(`<img[^>]+src=["']${escaped}["'][^>]*>\\n?`, "gi"), "");
}
