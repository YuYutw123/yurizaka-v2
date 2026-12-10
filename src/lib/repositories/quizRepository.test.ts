import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { callsOf, createSupabaseMock } from "../../../test/supabaseMock";
import { listQuizBooks, mapQuizBook, resetQuizBooksCache } from "./quizRepository";

describe("mapQuizBook", () => {
    it("整理欄位：年份、類型、標籤（沒有問法的略過）、去除空白", () => {
        expect(
            mapQuizBook({
                id: "1",
                isbn: "9786263554238",
                title: " 書名 ",
                author: " 作者 ",
                publisher: "",
                publish_date: "2024-05-01",
                image_url: null,
                series_id: "s1",
                book_types: [{ types: { name: "漫畫" } }, { types: [{ name: "輕小說" }] }],
                book_tags: [
                    { tags: { name: "校園", question: " 故事主要發生在學校裡嗎？ " } },
                    { tags: { name: "沒問法", question: null } },
                    { tags: { name: "空白問法", question: "  " } },
                ],
                original_publish_date: "2019-02-26",
            }),
        ).toEqual({
            id: "1",
            isbn: "9786263554238",
            title: "書名",
            author: "作者",
            publisher: null,
            publishYear: 2024,
            originalYear: 2019,
            types: ["漫畫", "輕小說"],
            tags: [{ name: "校園", question: "故事主要發生在學校裡嗎？" }],
            seriesId: "s1",
            imageUrl: null,
        });
    });

    it("沒有書名的資料排除；日期缺漏或無效時年份為 null", () => {
        expect(mapQuizBook({ id: "1", isbn: null, title: "  ", author: null, publisher: null, publish_date: null, image_url: null, series_id: null })).toBeNull();
        const book = mapQuizBook({ id: "2", isbn: null, title: "書", author: null, publisher: null, publish_date: "abcd", image_url: null, series_id: null });
        expect(book?.publishYear).toBeNull();
        expect(book?.originalYear).toBeNull();
        expect(book?.types).toEqual([]);
    });
});

describe("listQuizBooks", () => {
    beforeEach(() => resetQuizBooksCache());

    it("讀取未刪除的書並在快取期間內不重複查詢", async () => {
        const mock = createSupabaseMock({
            tables: {
                books: [{ data: [{ id: "1", isbn: null, title: "書", author: null, publisher: null, publish_date: null, image_url: null, series_id: null }], error: null }],
            },
        });
        mockState.client = mock.client;

        const first = await listQuizBooks();
        const second = await listQuizBooks();

        expect(first).toHaveLength(1);
        expect(second).toBe(first);
        expect(mock.queries.filter((q) => q.table === "books")).toHaveLength(1);
        expect(callsOf(mock.queries, "books", "is")).toEqual([["deleted_at", null]]);
        expect(callsOf(mock.queries, "books", "range")).toEqual([[0, 999]]);
    });

    it("查詢失敗時丟出錯誤", async () => {
        mockState.client = createSupabaseMock({ tables: { books: [{ data: null, error: { message: "boom" } }] } }).client;
        await expect(listQuizBooks()).rejects.toThrow("boom");
    });
});
