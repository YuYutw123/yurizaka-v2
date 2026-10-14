import { describe, expect, it, vi } from "vitest";
import { buildProxiedPublicUrl, getImageBucket } from "./storage";

const PUBLIC_URL = "https://project.supabase.co/storage/v1/object/public/article_images/posts/a.png?v=2";

describe("getImageBucket", () => {
    it("未設定時使用預設 bucket", () => {
        vi.stubEnv("SUPABASE_STORAGE_BUCKET", "");
        expect(getImageBucket()).toBe("article_images");
    });

    it("使用環境變數設定的 bucket", () => {
        vi.stubEnv("SUPABASE_STORAGE_BUCKET", " covers ");
        expect(getImageBucket()).toBe("covers");
    });
});

describe("buildProxiedPublicUrl", () => {
    it("沒有代理網域時原樣回傳", () => {
        vi.stubEnv("IMAGE_PROXY_BASE_URL", "");
        vi.stubEnv("NEXT_PUBLIC_IMAGE_PROXY_BASE_URL", "");
        expect(buildProxiedPublicUrl(PUBLIC_URL)).toBe(PUBLIC_URL);
    });

    it("換成代理網域並保留路徑與 query", () => {
        vi.stubEnv("IMAGE_PROXY_BASE_URL", "https://img.yurizaka.com/");
        expect(buildProxiedPublicUrl(PUBLIC_URL)).toBe(
            "https://img.yurizaka.com/storage/v1/object/public/article_images/posts/a.png?v=2",
        );
    });

    it("代理網址帶路徑前綴時保留前綴", () => {
        vi.stubEnv("IMAGE_PROXY_BASE_URL", "https://cdn.example.com/images/");
        expect(buildProxiedPublicUrl(PUBLIC_URL)).toBe(
            "https://cdn.example.com/images/storage/v1/object/public/article_images/posts/a.png?v=2",
        );
    });

    it("網址無法解析時原樣回傳", () => {
        vi.stubEnv("IMAGE_PROXY_BASE_URL", "not a url");
        expect(buildProxiedPublicUrl(PUBLIC_URL)).toBe(PUBLIC_URL);
    });
});
