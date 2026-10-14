import { describe, expect, it } from "vitest";
import {
    articleIdFromPath,
    buildUploadFolder,
    extractImageUrls,
    isUploadScope,
    isUuid,
    parseStorageObjectUrl,
    removeImageFromContent,
    topFolderOf,
} from "./storagePaths";

const ARTICLE_ID = "0b1e7a5e-1c2d-4e5f-9a8b-123456789abc";
const STORAGE_URL = `https://img.yurizaka.com/storage/v1/object/public/article_images/articles/${ARTICLE_ID}/abc-image.png`;
const EXTERNAL_URL = "https://example.com/cover.jpg";

describe("isUuid / isUploadScope", () => {
    it("只接受標準 UUID", () => {
        expect(isUuid(ARTICLE_ID)).toBe(true);
        expect(isUuid("not-a-uuid")).toBe(false);
        expect(isUuid(`${ARTICLE_ID}/../x`)).toBe(false);
        expect(isUuid(null)).toBe(false);
    });

    it("只接受定義好的上傳用途", () => {
        expect(isUploadScope("articles")).toBe(true);
        expect(isUploadScope("carousels")).toBe(true);
        expect(isUploadScope("posts")).toBe(false);
        expect(isUploadScope(undefined)).toBe(false);
    });
});

describe("buildUploadFolder", () => {
    const now = new Date(2026, 9, 14);

    it("文章圖片放在 articles/{id}", () => {
        expect(buildUploadFolder("articles", ARTICLE_ID, now)).toBe(`articles/${ARTICLE_ID}`);
    });

    it("其他用途依年月分類", () => {
        expect(buildUploadFolder("carousels", null, now)).toBe("carousels/2026/10");
        expect(buildUploadFolder("books", null, new Date(2026, 0, 3))).toBe("books/2026/01");
    });

    it("文章沒有合法 id 時退回 misc，避免路徑注入", () => {
        expect(buildUploadFolder("articles", "../../etc", now)).toBe("misc/2026/10");
        expect(buildUploadFolder("articles", null, now)).toBe("misc/2026/10");
    });
});

describe("articleIdFromPath / topFolderOf", () => {
    it("從 articles/{id}/ 路徑取出文章 id", () => {
        expect(articleIdFromPath(`articles/${ARTICLE_ID}/a.png`)).toBe(ARTICLE_ID);
        expect(articleIdFromPath("articles/not-uuid/a.png")).toBeNull();
        expect(articleIdFromPath("posts/2026/09/a.png")).toBeNull();
    });

    it("取出最上層資料夾", () => {
        expect(topFolderOf("posts/2026/09/a.png")).toBe("posts");
        expect(topFolderOf("a.png")).toBe("a.png");
    });
});

describe("parseStorageObjectUrl", () => {
    it("解析代理網址與 Supabase 原始網址", () => {
        expect(parseStorageObjectUrl(STORAGE_URL)).toEqual({
            bucket: "article_images",
            path: `articles/${ARTICLE_ID}/abc-image.png`,
        });
        expect(
            parseStorageObjectUrl("https://project.supabase.co/storage/v1/object/public/article_images/posts/2026/09/a.png?v=1"),
        ).toEqual({ bucket: "article_images", path: "posts/2026/09/a.png" });
    });

    it("decode 被編碼的路徑", () => {
        expect(parseStorageObjectUrl("https://x/storage/v1/object/public/b/posts/%E5%9C%96.png")?.path).toBe("posts/圖.png");
    });

    it("外部網址回傳 null", () => {
        expect(parseStorageObjectUrl(EXTERNAL_URL)).toBeNull();
    });
});

describe("extractImageUrls", () => {
    it("擷取 Markdown 與 HTML 圖片網址並去重", () => {
        const md = [
            `![a](${STORAGE_URL})`,
            `![b](${EXTERNAL_URL} "標題")`,
            `![c](<${EXTERNAL_URL}>)`,
            `<img src="${STORAGE_URL}" width="100">`,
            `[一般連結](https://example.com/page)`,
        ].join("\n");
        expect(extractImageUrls(md)).toEqual([STORAGE_URL, EXTERNAL_URL]);
    });

    it("沒有圖片時回傳空陣列", () => {
        expect(extractImageUrls("# 標題\n\n純文字")).toEqual([]);
    });
});

describe("removeImageFromContent", () => {
    it("只移除指定網址的圖片（含 Markdown 與 HTML）", () => {
        const md = `前言\n![a](${STORAGE_URL})\n中間\n![b](${EXTERNAL_URL})\n<img src="${STORAGE_URL}" alt="x">\n結尾`;
        expect(removeImageFromContent(md, STORAGE_URL)).toBe(`前言\n中間\n![b](${EXTERNAL_URL})\n結尾`);
    });

    it("網址中的正規表達式特殊字元不會造成誤刪", () => {
        const special = "https://example.com/a.png?w=1&h=(2)";
        const other = "https://example.com/aXpng";
        const md = `![x](${special})\n![y](${other})`;
        expect(removeImageFromContent(md, special)).toBe(`![y](${other})`);
    });
});
