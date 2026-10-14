import type { UploadScope } from "@/lib/storagePaths";

export type UploadedImage = { url: string; path: string };

/** 前端上傳圖片到 Supabase Storage（依 scope 分資料夾；文章需帶 ownerId = 文章 id） */
export async function uploadImage(file: File, options: { scope: UploadScope; ownerId?: string; fallbackError: string }): Promise<UploadedImage> {
    const body = new FormData();
    body.append("file", file, file.name || "image");
    body.append("scope", options.scope);
    if (options.ownerId) body.append("ownerId", options.ownerId);

    const res = await fetch("/api/uploads/image", { method: "POST", body });
    const payload = (await res.json().catch(() => null)) as (Partial<UploadedImage> & { message?: string }) | null;
    if (!res.ok || !payload?.url || !payload.path) {
        throw new Error(payload?.message || options.fallbackError);
    }
    return { url: payload.url, path: payload.path };
}
