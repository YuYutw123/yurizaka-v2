import { beforeEach, describe, expect, it, vi } from "vitest";
import { callsOf, createSupabaseMock } from "../../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { getRecommendedBooks, listFeedItems } from "./homeRepository";
import { homeFeed } from "@/lib/strings";

describe("listFeedItems", () => {
    beforeEach(() => {
        mockState.client = null;
    });

    it("依分類與頁碼查詢，並排除「系統」分類", async () => {
        const mock = createSupabaseMock({
            tables: {
                categories: [{ data: { id: "sys-id" } }],
                articles: [
                    {
                        data: [
                            { title: "公告一", content: null, type: "公告", created_at: "2026-10-01T10:00:00Z", slug: "a1" },
                            { title: null, content: null, type: null, created_at: "2026-09-30T10:00:00Z", slug: null },
                        ],
                        count: 9,
                    },
                ],
            },
        });
        mockState.client = mock.client;

        const page = await listFeedItems("公告", 2, 4);

        expect(page.total).toBe(9);
        expect(page.items).toEqual([
            { category: "公告", date: "2026-10-01", title: "公告一", slug: "a1" },
            { category: homeFeed.defaultCategory, date: "2026-09-30", title: homeFeed.untitledArticle, slug: null },
        ]);
        expect(callsOf(mock.queries, "articles", "eq")).toContainEqual(["type", "公告"]);
        expect(callsOf(mock.queries, "articles", "range")).toEqual([[4, 7]]);
        expect(callsOf(mock.queries, "articles", "or")).toEqual([["category_id.is.null,category_id.neq.sys-id"]]);
    });

    it("沒有「系統」分類時不加排除條件", async () => {
        const mock = createSupabaseMock({ tables: { categories: [{ data: null }], articles: [{ data: [], count: 0 }] } });
        mockState.client = mock.client;

        expect(await listFeedItems("資訊")).toEqual({ items: [], total: 0 });
        expect(callsOf(mock.queries, "articles", "or")).toEqual([]);
        expect(callsOf(mock.queries, "articles", "range")).toEqual([[0, 3]]);
    });

    it("查詢錯誤時丟出例外", async () => {
        const mock = createSupabaseMock({ tables: { categories: [{ data: null }], articles: [{ error: { message: "boom" } }] } });
        mockState.client = mock.client;
        await expect(listFeedItems("資訊")).rejects.toThrow("boom");
    });
});

describe("getRecommendedBooks", () => {
    it("沒有書時回傳空陣列", async () => {
        const mock = createSupabaseMock({ tables: { books: [{ count: 0 }] } });
        mockState.client = mock.client;
        expect(await getRecommendedBooks(3)).toEqual([]);
    });

    it("回傳指定數量，並組出類型與作者資訊", async () => {
        const rows = [
            { id: "11111111-aaaa", isbn: "9786263554238", title: "安達與島村", author: "入間人間", publisher: "台灣角川", book_types: [{ types: { name: "輕小說" } }] },
            { id: "22222222-bbbb", isbn: null, title: null, author: null, publisher: null, book_types: [] },
            { id: "33333333-cccc", isbn: "978000", title: "C", author: "X", publisher: null, book_types: [{ types: [{ name: "漫畫" }] }] },
        ];
        const mock = createSupabaseMock({ tables: { books: [{ count: 3 }, { data: rows }] } });
        mockState.client = mock.client;

        const books = await getRecommendedBooks(3);
        expect(books).toHaveLength(3);
        expect(books).toContainEqual({ isbn: "9786263554238", title: "安達與島村", meta: "輕小說", description: "入間人間・台灣角川" });
        expect(books).toContainEqual({ isbn: "22222222", title: homeFeed.untitledBook, meta: homeFeed.defaultBookMeta, description: homeFeed.defaultBookDesc });
        expect(books).toContainEqual({ isbn: "33333333", title: "C", meta: "漫畫", description: "X" });
    });

    it("查詢錯誤時回傳空陣列（文章頁也會用到，不能讓整頁壞掉）", async () => {
        vi.spyOn(console, "warn").mockImplementation(() => {});
        const mock = createSupabaseMock({ tables: { books: [{ count: 5 }, { error: { message: "boom" } }] } });
        mockState.client = mock.client;
        expect(await getRecommendedBooks(3)).toEqual([]);
    });
});
