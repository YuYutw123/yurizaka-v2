import { beforeEach, describe, expect, it, vi } from "vitest";
import { callsOf, createSupabaseMock } from "../../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { listBookEntries, listPublicBooklistEntries, listPublishedPostEntries } from "./sitemapRepository";

describe("sitemapRepository", () => {
    beforeEach(() => {
        mockState.client = null;
    });

    it("文章：只列已發布、排除系統分類，lastModified 用 updated_at", async () => {
        const mock = createSupabaseMock({
            tables: {
                categories: [{ data: { id: "sys" } }],
                articles: [
                    {
                        data: [
                            { slug: "a", created_at: "2026-01-01", updated_at: "2026-02-01" },
                            { slug: null, created_at: "2026-01-01", updated_at: null },
                            { slug: "b", created_at: "2026-03-01", updated_at: null },
                        ],
                    },
                ],
            },
        });
        mockState.client = mock.client;

        expect(await listPublishedPostEntries()).toEqual([
            { path: "/posts/a", lastModified: "2026-02-01" },
            { path: "/posts/b", lastModified: "2026-03-01" },
        ]);
        expect(callsOf(mock.queries, "articles", "eq")).toContainEqual(["status", "published"]);
        expect(callsOf(mock.queries, "articles", "or")).toEqual([["category_id.is.null,category_id.neq.sys"]]);
    });

    it("書籍：以 ISBN 為網址並編碼", async () => {
        mockState.client = createSupabaseMock({
            tables: { books: [{ data: [{ isbn: "978 957", updated_at: "2026-10-01" }, { isbn: null, updated_at: "x" }] }] },
        }).client;
        expect(await listBookEntries()).toEqual([{ path: "/books/978%20957", lastModified: "2026-10-01" }]);
    });

    it("書單：網址為 share_token 前 8 碼大寫", async () => {
        mockState.client = createSupabaseMock({
            tables: { user_book_lists: [{ data: [{ share_token: "220cf161abcdef", created_at: "2026-01-01", updated_at: null }] }] },
        }).client;
        expect(await listPublicBooklistEntries()).toEqual([{ path: "/booklist/220CF161", lastModified: "2026-01-01" }]);
    });

    it("查詢失敗時丟出例外（由 sitemap 決定略過）", async () => {
        mockState.client = createSupabaseMock({ tables: { books: [{ error: { message: "boom" } }] } }).client;
        await expect(listBookEntries()).rejects.toThrow("boom");
    });
});
