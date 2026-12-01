import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../../../../../test/supabaseMock";

const mocks = vi.hoisted(() => ({
    requireAuth: vi.fn(),
    canManageArticleImages: vi.fn(),
    client: null as unknown,
    uploads: [] as { bucket: string; path: string }[],
}));
vi.mock("@/server/requireAuth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/server/articleImageAccess", () => ({ canManageArticleImages: mocks.canManageArticleImages }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mocks.client }));

import { POST } from "./route";

const ID = "0b1e7a5e-1c2d-4e5f-9a8b-123456789abc";

const PNG_BYTES = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

function upload(fields: Record<string, string>, file: File | null = new File([PNG_BYTES], "My Photo.PNG", { type: "image/png" })) {
    const form = new FormData();
    if (file) form.append("file", file);
    for (const [k, v] of Object.entries(fields)) form.append(k, v);
    return POST(new Request("http://localhost/api/uploads/image", { method: "POST", body: form }));
}

describe("POST /api/uploads/image", () => {
    beforeEach(() => {
        vi.stubEnv("SUPABASE_STORAGE_BUCKET", "article_images");
        vi.stubEnv("IMAGE_PROXY_BASE_URL", "https://img.yurizaka.com");
        mocks.uploads = [];
        const mock = createSupabaseMock();
        // 加上 upload，記錄上傳路徑
        mocks.client = {
            ...mock.client,
            storage: {
                from: (bucket: string) => ({
                    ...mock.client.storage.from(bucket),
                    upload: async (path: string) => {
                        mocks.uploads.push({ bucket, path });
                        return { error: null };
                    },
                }),
            },
        };
        mocks.canManageArticleImages.mockResolvedValue(true);
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "editor" });
    });

    it("未登入回傳 401", async () => {
        mocks.requireAuth.mockRejectedValue(new Error("UNAUTHORIZED"));
        expect((await upload({ scope: "carousels" })).status).toBe(401);
    });

    it("文章圖片上傳到 articles/{id}/，檔名清理並回傳代理網址", async () => {
        const res = await upload({ scope: "articles", ownerId: ID });
        expect(res.status).toBe(201);
        const body = await res.json();
        expect(body.path).toMatch(new RegExp(`^articles/${ID}/[0-9a-f-]{36}-my-photo\\.png$`));
        expect(body.url).toBe(`https://img.yurizaka.com/storage/v1/object/public/article_images/${body.path}`);
        expect(mocks.uploads).toEqual([{ bucket: "article_images", path: body.path }]);
    });

    it("輪播圖片依年月分類", async () => {
        const body = await (await upload({ scope: "carousels" })).json();
        expect(body.path).toMatch(/^carousels\/\d{4}\/\d{2}\//);
    });

    it("未指定用途時放在 misc/", async () => {
        const body = await (await upload({})).json();
        expect(body.path).toMatch(/^misc\/\d{4}\/\d{2}\//);
    });

    it("文章圖片缺少合法 ownerId 回傳 400", async () => {
        expect((await upload({ scope: "articles" })).status).toBe(400);
        expect((await upload({ scope: "articles", ownerId: "../x" })).status).toBe(400);
    });

    it("writer 可以上傳自己文章的圖片，但不能上傳輪播圖片", async () => {
        mocks.requireAuth.mockResolvedValue({ id: "w1", role: "writer" });
        expect((await upload({ scope: "articles", ownerId: ID })).status).toBe(201);
        expect((await upload({ scope: "carousels" })).status).toBe(403);
    });

    it("沒有該文章的權限回傳 403", async () => {
        mocks.canManageArticleImages.mockResolvedValue(false);
        expect((await upload({ scope: "articles", ownerId: ID })).status).toBe(403);
        expect(mocks.uploads).toEqual([]);
    });

    it("拒絕非圖片與缺少檔案", async () => {
        expect((await upload({ scope: "carousels" }, new File(["x"], "a.txt", { type: "text/plain" }))).status).toBe(400);
        expect((await upload({ scope: "carousels" }, null)).status).toBe(400);
    });

    it("以檔案內容判斷格式：偽裝成圖片的檔案與 SVG 都拒絕，不寫入 Storage", async () => {
        expect((await upload({ scope: "books" }, new File(["<script>alert(1)</script>"], "evil.png", { type: "image/png" }))).status).toBe(400);
        expect((await upload({ scope: "books" }, new File(["<svg xmlns='http://www.w3.org/2000/svg'/>"], "a.svg", { type: "image/svg+xml" }))).status).toBe(400);
        expect(mocks.uploads).toEqual([]);
    });

    it("副檔名與宣告的格式不符時，以偵測到的格式為準", async () => {
        const body = await (await upload({ scope: "books" }, new File([PNG_BYTES], "cover.jpg", { type: "image/jpeg" }))).json();
        expect(body.path).toMatch(/-cover\.png$/);
    });

    it("超過 10MB 回傳 413", async () => {
        const big = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "big.png", { type: "image/png" });
        expect((await upload({ scope: "books" }, big)).status).toBe(413);
        expect(mocks.uploads).toEqual([]);
    });
});
