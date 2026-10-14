/** Supabase Storage 共用設定（上傳與圖片管理使用同一個 bucket） */
export function getImageBucket(): string {
    return process.env.SUPABASE_STORAGE_BUCKET?.trim() || "article_images";
}

/** 若有設定圖片代理網域（如 img.yurizaka.com），把 Supabase 公開網址換成代理網址 */
export function buildProxiedPublicUrl(publicUrl: string): string {
    const proxyBase = process.env.IMAGE_PROXY_BASE_URL?.trim() || process.env.NEXT_PUBLIC_IMAGE_PROXY_BASE_URL?.trim();
    if (!proxyBase) return publicUrl;

    try {
        const proxy = new URL(proxyBase);
        const original = new URL(publicUrl);
        const proxyPathBase = proxy.pathname.replace(/\/$/, "");
        return `${proxy.origin}${proxyPathBase}${original.pathname}${original.search}`;
    } catch {
        return publicUrl;
    }
}
