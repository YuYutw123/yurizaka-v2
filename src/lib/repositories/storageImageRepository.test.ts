import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { deleteStorageImages, listFolderImages, listStorageImages } from "./storageImageRepository";

const ARTICLE_ID = "0b1e7a5e-1c2d-4e5f-9a8b-123456789abc";
const BUCKET = "article_images";
const proxied = (path: string) => `https://img.yurizaka.com/storage/v1/object/public/${BUCKET}/${path}`;
const file = (name: string, created_at: string, size = 100) => ({ name, id: `id-${name}`, created_at, metadata: { size, mimetype: "image/png" } });
const folder = (name: string) => ({ name, id: null });

function setup(tables: NonNullable<Parameters<typeof createSupabaseMock>[0]>["tables"] = {}) {
    const mock = createSupabaseMock({
        storage: {
            "": [folder("articles"), folder("posts")],
            articles: [folder(ARTICLE_ID)],
            [`articles/${ARTICLE_ID}`]: [file("a.png", "2026-10-10T00:00:00Z"), file(".emptyFolderPlaceholder", "2026-10-01T00:00:00Z")],
            posts: [folder("2026")],
            "posts/2026": [folder("09")],
            "posts/2026/09": [file("old.png", "2026-09-01T00:00:00Z", 2048), file("unused.png", "2026-09-02T00:00:00Z")],
        },
        tables: {
            articles: [{ data: [] }],
            carousels: [{ data: [] }],
            books: [{ data: [] }],
            ...tables,
        },
    });
    mockState.client = mock.client;
    return mock;
}

describe("listStorageImages", () => {
    beforeEach(() => {
        vi.stubEnv("SUPABASE_STORAGE_BUCKET", BUCKET);
        vi.stubEnv("IMAGE_PROXY_BASE_URL", "https://img.yurizaka.com");
    });

    it("遞迴列出所有資料夾的檔案，略過資料夾佔位檔，並依上傳時間新到舊排序", async () => {
        setup();
        const { bucket, images } = await listStorageImages();

        expect(bucket).toBe(BUCKET);
        expect(images.map((i) => i.path)).toEqual([`articles/${ARTICLE_ID}/a.png`, "posts/2026/09/unused.png", "posts/2026/09/old.png"]);
        expect(images[2]).toMatchObject({ name: "old.png", size: 2048, mimeType: "image/png", url: proxied("posts/2026/09/old.png") });
    });

    it("偵測文章內文、縮圖、輪播、書籍的引用，已刪除的資料以 deleted 標示", async () => {
        setup({
            articles: [
                {
                    data: [
                        { id: ARTICLE_ID, title: "活動公告", content: `內文 ![](${proxied(`articles/${ARTICLE_ID}/a.png`)})`, thunbnail: null, deleted_at: null },
                        { id: "art-2", title: "舊文章", content: "沒有圖", thunbnail: proxied("posts/2026/09/old.png"), deleted_at: null },
                        { id: "art-3", title: "已刪文章", content: proxied("posts/2026/09/old.png"), thunbnail: null, deleted_at: "2026-10-01" },
                    ],
                },
            ],
            carousels: [{ data: [{ id: "car-1", title: "測試", image_url: proxied("posts/2026/09/old.png"), deleted_at: "2026-09-20" }] }],
            books: [{ data: [{ id: "book-1", title: "安達與島村", image_url: proxied("posts/2026/09/old.png"), deleted_at: null }] }],
        });

        const { images } = await listStorageImages();
        const byPath = Object.fromEntries(images.map((i) => [i.path, i]));

        expect(byPath[`articles/${ARTICLE_ID}/a.png`].usages).toEqual([
            { type: "article", id: ARTICLE_ID, title: "活動公告", href: `/dashboard/blog/${ARTICLE_ID}`, deleted: false },
        ]);

        const old = byPath["posts/2026/09/old.png"].usages;
        expect(old.map((u) => [u.type, u.id, u.deleted])).toEqual([
            ["article", "art-2", false],
            ["book", "book-1", false],
            // 已刪除的引用排在後面
            ["article", "art-3", true],
            ["carousel", "car-1", true],
        ]);

        expect(byPath["posts/2026/09/unused.png"].usages).toEqual([]);
    });

    it("articles/{id}/ 底下的檔案標示所屬文章；文章不存在時 exists 為 false", async () => {
        setup({ articles: [{ data: [{ id: ARTICLE_ID, title: "活動公告", content: "", thunbnail: null, deleted_at: null }] }] });
        const { images } = await listStorageImages();
        expect(images.find((i) => i.path.startsWith("articles/"))?.ownerArticle).toEqual({
            id: ARTICLE_ID,
            title: "活動公告",
            deleted: false,
            exists: true,
        });
        expect(images.find((i) => i.path.startsWith("posts/"))?.ownerArticle).toBeNull();

        setup();
        const { images: noArticle } = await listStorageImages();
        expect(noArticle[0].ownerArticle).toMatchObject({ id: ARTICLE_ID, exists: false });
    });

    it("比對 URL 編碼過的路徑", async () => {
        const mock = createSupabaseMock({
            storage: { "": [folder("misc")], misc: [file("中文 圖.png", "2026-10-01T00:00:00Z")] },
            tables: {
                articles: [{ data: [{ id: "x", title: "T", content: proxied(encodeURI("misc/中文 圖.png")), thunbnail: null, deleted_at: null }] }],
                carousels: [{ data: [] }],
                books: [{ data: [] }],
            },
        });
        mockState.client = mock.client;
        const { images } = await listStorageImages();
        expect(images[0].usages.map((u) => u.id)).toEqual(["x"]);
    });

    it("引用來源查詢失敗時丟出例外", async () => {
        setup({ carousels: [{ error: { message: "carousels failed" } }] });
        await expect(listStorageImages()).rejects.toThrow("carousels failed");
    });
});

describe("listFolderImages / deleteStorageImages", () => {
    beforeEach(() => {
        vi.stubEnv("SUPABASE_STORAGE_BUCKET", BUCKET);
        vi.stubEnv("IMAGE_PROXY_BASE_URL", "");
    });

    it("只列出單一資料夾（不遞迴）", async () => {
        const mock = setup();
        const files = await listFolderImages("posts/2026/09");
        expect(files.map((f) => f.name)).toEqual(["unused.png", "old.png"]);
        expect(mock.storageCalls.filter((c) => c.method === "list")).toHaveLength(1);
    });

    it("刪除後回傳實際刪除的路徑", async () => {
        const mock = setup();
        expect(await deleteStorageImages(["posts/2026/09/old.png"])).toEqual(["posts/2026/09/old.png"]);
        expect(mock.storageCalls).toContainEqual({ method: "remove", args: [BUCKET, ["posts/2026/09/old.png"]] });
    });

    it("Storage 刪除失敗時丟出例外", async () => {
        mockState.client = createSupabaseMock({ removeResult: { data: null, error: { message: "denied" } } }).client;
        await expect(deleteStorageImages(["a.png"])).rejects.toThrow("denied");
    });
});
