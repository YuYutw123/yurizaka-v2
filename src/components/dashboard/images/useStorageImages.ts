"use client";

import { useCallback, useEffect, useState } from "react";
import type { StorageImage } from "@/types/storage-image";

export function useStorageImages() {
    const [images, setImages] = useState<StorageImage[]>([]);
    const [bucket, setBucket] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    const refetch = useCallback(async () => {
        setLoading(true);
        setError(false);
        try {
            const res = await fetch("/api/admin/images", { cache: "no-store" });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = (await res.json()) as { bucket: string; images: StorageImage[] };
            setImages(data.images);
            setBucket(data.bucket);
        } catch (err) {
            console.error("Failed to load storage images", err);
            setError(true);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void refetch();
    }, [refetch]);

    /** 永久刪除，回傳實際刪除的路徑；失敗時丟出錯誤 */
    const removeImages = useCallback(async (paths: string[]): Promise<string[]> => {
        const res = await fetch("/api/admin/images", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paths }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { deleted } = (await res.json()) as { deleted: string[] };
        const removed = new Set(deleted);
        setImages((prev) => prev.filter((img) => !removed.has(img.path)));
        return deleted;
    }, []);

    return { images, bucket, loading, error, refetch, removeImages };
}
