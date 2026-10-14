"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { extractImageUrls, parseStorageObjectUrl } from "@/lib/storagePaths";
import type { StorageFile } from "@/types/storage-image";

export type ArticleImageItem = {
    key: string;
    /** 內文中使用的網址（未使用的檔案則為公開網址） */
    url: string;
    name: string;
    /** Storage 路徑；外部圖片為 null */
    path: string | null;
    size: number | null;
    inContent: boolean;
    isThumbnail: boolean;
    /** 位於本文章資料夾 articles/{id}/ */
    inFolder: boolean;
};

const fileNameOf = (pathOrUrl: string) => decodeURIComponent(pathOrUrl.split(/[/?#]/).filter(Boolean).pop() ?? pathOrUrl);

/**
 * 合併「本文章資料夾內的檔案」與「內文 / 縮圖引用的圖片」成單一清單。
 * 內文是即時比對（不需先儲存），資料夾內容由 API 取得。
 */
export function useArticleImages(articleId: string, markdown: string, thumbnail: string) {
    const [files, setFiles] = useState<StorageFile[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const refetch = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetch(`/api/articles/${articleId}/images`, { cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = (await res.json()) as { images: StorageFile[] };
            setFiles(data.images);
        } catch (err) {
            console.error("Failed to load article images", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, [articleId]);

    useEffect(() => {
        void refetch();
    }, [refetch]);

    const items = useMemo(() => {
        const byKey = new Map<string, ArticleImageItem>();
        const folderPrefix = `articles/${articleId}/`;

        const upsert = (url: string, patch: Partial<ArticleImageItem>) => {
            const path = parseStorageObjectUrl(url)?.path ?? null;
            const key = path ?? url;
            const existing = byKey.get(key);
            byKey.set(key, {
                key,
                url: existing?.inContent || existing?.isThumbnail ? existing.url : url,
                name: fileNameOf(path ?? url),
                path,
                size: existing?.size ?? null,
                inContent: existing?.inContent ?? false,
                isThumbnail: existing?.isThumbnail ?? false,
                inFolder: path?.startsWith(folderPrefix) ?? false,
                ...patch,
            });
        };

        for (const url of extractImageUrls(markdown)) upsert(url, { inContent: true });
        if (thumbnail.trim()) upsert(thumbnail.trim(), { isThumbnail: true });
        for (const file of files) {
            const existing = byKey.get(file.path);
            if (existing) byKey.set(file.path, { ...existing, size: file.size, inFolder: true });
            else upsert(file.url, { size: file.size, inFolder: true });
        }

        // 使用中的排前面
        return [...byKey.values()].sort((a, b) => Number(b.inContent || b.isThumbnail) - Number(a.inContent || a.isThumbnail));
    }, [articleId, files, markdown, thumbnail]);

    const removeFile = useCallback(
        async (path: string): Promise<void> => {
            const res = await fetch(`/api/articles/${articleId}/images`, {
                method: "DELETE",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ path }),
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            setFiles((prev) => prev.filter((f) => f.path !== path));
        },
        [articleId],
    );

    return { items, loading, error, refetch, removeFile };
}
