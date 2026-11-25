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

    it("書籍：有效 ISBN 用 ISBN，其他用 ID 前 8 碼", async () => {
        mockState.client = createSupabaseMock({
            tables: {
                books: [{
                    data: [
                        { id: "aaaaaaaa-1", isbn: "9786263554238", updated_at: "2026-10-01", created_at: null },
                        { id: "bbbbbbbb-2", isbn: null, updated_at: null, created_at: "2026-09-01" },
                        { id: "cccccccc-3", isbn: "私のブルーガーネット", updated_at: "2026-08-01", created_at: null },
                    ],
                }],
            },
        }).client;
        expect(await listBookEntries()).toEqual([
            { path: "/books/9786263554238", lastModified: "2026-10-01" },
            { path: "/books/BBBBBBBB", lastModified: "2026-09-01" },
            { path: "/books/CCCCCCCC", lastModified: "2026-08-01" },
        ]);
    });

    it("書籍：超過 1000 筆時分頁讀完", async () => {
        const page = (start: number, count: number) =>
            Array.from({ length: count }, (_, i) => ({ id: `${String(start + i).padStart(8, "0")}-x`, isbn: null, updated_at: "2026-01-01", created_at: null }));
        const mock = createSupabaseMock({ tables: { books: [{ data: page(0, 1000) }, { data: page(1000, 5) }] } });
        mockState.client = mock.client;
        expect(await listBookEntries()).toHaveLength(1005);
        expect(callsOf(mock.queries, "books", "range", 0)).toEqual([[0, 999]]);
        expect(callsOf(mock.queries, "books", "range", 1)).toEqual([[1000, 1999]]);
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
