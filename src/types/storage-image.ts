export type ImageUsageType = "article" | "carousel" | "book";

export type ImageUsage = {
    type: ImageUsageType;
    id: string;
    title: string;
    /** 後台編輯頁連結 */
    href: string;
    /** 引用來源已被（軟）刪除 */
    deleted: boolean;
};

/** Storage 中的檔案基本資訊 */
export type StorageFile = {
    /** bucket 內的完整路徑，例如 posts/2026/10/xxx.png */
    path: string;
    name: string;
    size: number;
    mimeType: string;
    createdAt: string | null;
    url: string;
};

export type StorageImage = StorageFile & {
    /** 引用此圖片的文章 / 輪播 / 書籍（含已刪除的資料，以 deleted 標示） */
    usages: ImageUsage[];
    /** 位於 articles/{id}/ 資料夾時所屬的文章 */
    ownerArticle: { id: string; title: string; deleted: boolean; exists: boolean } | null;
};
