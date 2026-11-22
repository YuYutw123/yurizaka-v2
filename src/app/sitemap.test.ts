import { describe, expect, it, vi } from "vitest";

const repo = vi.hoisted(() => ({
    listPublishedPostEntries: vi.fn(),
    listBookEntries: vi.fn(),
    listPublicBooklistEntries: vi.fn(),
    listVoteEntries: vi.fn().mockResolvedValue([]),
}));
vi.mock("@/lib/repositories/sitemapRepository", () => repo);

import sitemap from "./sitemap";
import { SITE_URL } from "@/lib/seo";

describe("sitemap", () => {
    it("包含靜態頁、文章、書籍、公開書單，網址皆為絕對網址", async () => {
        repo.listPublishedPostEntries.mockResolvedValue([{ path: "/posts/a", lastModified: "2026-02-01" }]);
        repo.listBookEntries.mockResolvedValue([{ path: "/books/1", lastModified: "2026-03-01" }]);
        repo.listPublicBooklistEntries.mockResolvedValue([{ path: "/booklist/ABC", lastModified: "2026-04-01" }]);

        repo.listVoteEntries.mockResolvedValue([{ path: "/votes/v1", lastModified: "2026-05-01" }]);

        const entries = await sitemap();
        const urls = entries.map((e) => e.url);
        expect(urls).toContain(`${SITE_URL}/`);
        expect(urls).toContain(`${SITE_URL}/explore/booklists`);
        expect(entries.find((e) => e.url === `${SITE_URL}/posts/a`)).toMatchObject({ lastModified: "2026-02-01", priority: 0.8 });
        expect(urls).toContain(`${SITE_URL}/books/1`);
        expect(urls).toContain(`${SITE_URL}/booklist/ABC`);
        expect(urls).toContain(`${SITE_URL}/votes/v1`);
        expect(urls.every((u) => u.startsWith(SITE_URL))).toBe(true);
    });

    it("某一類查詢失敗時只略過該類，其他照常產生", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        repo.listPublishedPostEntries.mockRejectedValue(new Error("db down"));
        repo.listBookEntries.mockResolvedValue([{ path: "/books/1", lastModified: "2026-03-01" }]);
        repo.listPublicBooklistEntries.mockResolvedValue([]);

        const urls = (await sitemap()).map((e) => e.url);
        expect(urls).toContain(`${SITE_URL}/books/1`);
        expect(urls.some((u) => u.includes("/posts/"))).toBe(false);
    });
});
