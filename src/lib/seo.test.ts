import { describe, expect, it } from "vitest";
import {
    absoluteUrl,
    articleJsonLd,
    breadcrumbJsonLd,
    buildMetadata,
    DEFAULT_OG_IMAGE,
    NO_INDEX,
    plainTextExcerpt,
    serializeJsonLd,
    SITE_URL,
    siteJsonLd,
} from "./seo";
import { site } from "./strings";

describe("absoluteUrl", () => {
    it("站內路徑加上網域，絕對網址原樣回傳", () => {
        expect(absoluteUrl("/books/123")).toBe(`${SITE_URL}/books/123`);
        expect(absoluteUrl("books/123")).toBe(`${SITE_URL}/books/123`);
        expect(absoluteUrl("https://cdn.example.com/a.jpg")).toBe("https://cdn.example.com/a.jpg");
    });
});

describe("plainTextExcerpt", () => {
    it("移除 Markdown / HTML 語法並壓縮空白", () => {
        const md = "## 標題\n\n**粗體**與[連結](https://x)\n\n![圖](a.png)\n<b>HTML</b>\n```js\ncode()\n```\n:::spoiler\n結尾";
        expect(plainTextExcerpt(md)).toBe("標題 粗體與連結 HTML 結尾");
    });

    it("超過長度時截斷並加上刪節號", () => {
        expect(plainTextExcerpt("一".repeat(200), 10)).toBe(`${"一".repeat(10)}…`);
        expect(plainTextExcerpt(null)).toBe("");
    });
});

describe("buildMetadata", () => {
    it("每頁都有自己的 canonical 與完整 Open Graph（不會沿用首頁）", () => {
        const meta = buildMetadata({ title: "作品列表", description: "描述", path: "/worklist" });
        expect(meta.title).toBe("作品列表");
        expect(meta.alternates?.canonical).toBe("/worklist");
        expect(meta.openGraph).toMatchObject({
            title: `作品列表 | ${site.name}`,
            url: "/worklist",
            siteName: site.name,
            locale: "zh_TW",
            images: [DEFAULT_OG_IMAGE],
        });
        expect(meta.robots).toBeUndefined();
    });

    it("沒有標題時使用站名（不套 template）", () => {
        expect(buildMetadata({ path: "/" }).title).toEqual({ absolute: site.title });
    });

    it("文章帶發布時間與自訂分享圖；書籍用小卡", () => {
        const article = buildMetadata({ title: "A", path: "/posts/a", type: "article", publishedTime: "2026-10-01", images: [{ url: "https://img/a.jpg" }] });
        expect(article.openGraph).toMatchObject({ type: "article", publishedTime: "2026-10-01", images: [{ url: "https://img/a.jpg" }] });
        expect(article.twitter).toMatchObject({ card: "summary_large_image", images: ["https://img/a.jpg"] });

        const book = buildMetadata({ title: "B", path: "/books/b", type: "book" });
        expect(book.twitter).toMatchObject({ card: "summary" });
        expect(book.openGraph).not.toHaveProperty("publishedTime");
    });

    it("noIndex 時加上 robots", () => {
        expect(buildMetadata({ path: "/x", noIndex: true }).robots).toEqual(NO_INDEX);
    });
});

describe("JSON-LD", () => {
    it("WebSite 含站內搜尋，指向探索頁", () => {
        const [website, org] = siteJsonLd();
        expect(website).toMatchObject({ "@type": "WebSite", url: SITE_URL });
        expect(JSON.stringify(website)).toContain(`${SITE_URL}/explore?q={search_term_string}`);
        expect(org).toMatchObject({ "@type": "Organization", logo: `${SITE_URL}/logo.png` });
    });

    it("麵包屑依序編號並使用絕對網址", () => {
        expect(breadcrumbJsonLd([{ name: "首頁", path: "/" }, { name: "書", path: "/books/1" }])).toMatchObject({
            itemListElement: [
                { position: 1, name: "首頁", item: `${SITE_URL}/` },
                { position: 2, name: "書", item: `${SITE_URL}/books/1` },
            ],
        });
    });

    it("文章沒有縮圖時使用預設分享圖，修改時間預設為發布時間", () => {
        const ld = articleJsonLd({ title: "T", description: "D", path: "/posts/t", datePublished: "2026-10-01" });
        expect(ld).toMatchObject({ image: `${SITE_URL}${DEFAULT_OG_IMAGE.url}`, dateModified: "2026-10-01" });
    });

    it("序列化時跳脫 </script> 等字元，防止 XSS", () => {
        const out = serializeJsonLd({ name: '</script><script>alert("x")</script>&\u2028' });
        expect(out).not.toContain("</script>");
        expect(out).not.toContain("<");
        expect(out).toContain("\\u003c/script\\u003e");
        expect(JSON.parse(out)).toEqual({ name: '</script><script>alert("x")</script>&\u2028' });
    });
});
