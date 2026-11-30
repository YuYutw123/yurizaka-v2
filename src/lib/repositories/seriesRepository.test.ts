import { beforeEach, describe, expect, it, vi } from "vitest";
import { callsOf, createSupabaseMock } from "../../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { computeSeriesStats, createSeries, ensureSeries, deleteSeries, listSeries, normalizeSeriesName, renameSeries, setBooksSeries } from "./seriesRepository";

const S1 = "11111111-1111-4111-8111-111111111111";
const S2 = "22222222-2222-4222-8222-222222222222";
const BOOK_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BOOK_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

function use(options: Parameters<typeof createSupabaseMock>[0]) {
    const mock = createSupabaseMock(options);
    mockState.client = mock.client;
    return mock;
}

describe("seriesRepository", () => {
    beforeEach(() => {
        mockState.client = null;
    });

    it("normalizeSeriesName 壓縮空白，空白或過長回傳 null", () => {
        expect(normalizeSeriesName("  魔法少女   小圓 ")).toBe("魔法少女 小圓");
        expect(normalizeSeriesName("   ")).toBeNull();
        expect(normalizeSeriesName(123)).toBeNull();
        expect(normalizeSeriesName("a".repeat(101))).toBeNull();
    });

    it("listSeries 計算各系列的書籍數量", async () => {
        use({
            tables: {
                series: [{ data: [{ id: S1, name: "甲" }, { id: S2, name: "乙" }] }],
                books: [{ data: [{ series_id: S1 }, { series_id: S1 }, { series_id: S2 }] }],
            },
        });
        expect(await listSeries()).toEqual([
            { id: S1, name: "甲", bookCount: 2 },
            { id: S2, name: "乙", bookCount: 1 },
        ]);
    });

    it("computeSeriesStats 統計已歸類、未歸類、空系列與最大的系列", () => {
        const series = [
            { id: S1, name: "甲", bookCount: 3 },
            { id: S2, name: "乙", bookCount: 0 },
        ];
        expect(computeSeriesStats(series, 10)).toEqual({ seriesCount: 2, groupedBooks: 3, ungroupedBooks: 7, emptySeries: 1, largest: series[0] });
        expect(computeSeriesStats([], 0)).toEqual({ seriesCount: 0, groupedBooks: 0, ungroupedBooks: 0, emptySeries: 0, largest: null });
    });

    it("createSeries 名稱已存在時不新增", async () => {
        const mock = use({ tables: { series: [{ data: [{ id: S1, name: "甲" }] }] } });
        expect(await createSeries("甲")).toBe("exists");
        expect(callsOf(mock.queries, "series", "insert")).toHaveLength(0);
    });

    it("以名稱找系列不分大小寫，沿用既有系列的正式名稱，萬用字元會跳脫", async () => {
        const mock = use({ tables: { series: [{ data: [{ id: S1, name: "ABC" }] }] } });
        expect(await ensureSeries("abc")).toEqual({ id: S1, name: "ABC" });
        expect(callsOf(mock.queries, "series", "insert")).toHaveLength(0);

        const escaped = use({ tables: { series: [{ data: [{ id: S1, name: "a_b" }] }] } });
        await ensureSeries("a_b%");
        expect(callsOf(escaped.queries, "series", "ilike")).toEqual([["name", "a\\_b\\%"]]);
    });

    it("renameSeries 同步更新書籍的 series_name；名稱被其他系列使用時拒絕", async () => {
        const mock = use({
            tables: {
                series: [{ data: { id: S1, name: "甲" } }, { data: [] }, { data: { id: S1, name: "新名" } }],
            },
        });
        expect(await renameSeries(S1, "新名")).toEqual({ before: { id: S1, name: "甲" }, after: { id: S1, name: "新名" } });
        expect(callsOf(mock.queries, "books", "update")).toEqual([[{ series_name: "新名" }]]);

        use({ tables: { series: [{ data: { id: S1, name: "甲" } }, { data: [{ id: S2, name: "乙" }] }] } });
        expect(await renameSeries(S1, "乙")).toBe("exists");
    });

    it("setBooksSeries 只更新有變動的書，並回傳前後狀態", async () => {
        const mock = use({
            tables: {
                series: [{ data: { id: S1, name: "甲" } }],
                books: [
                    {
                        data: [
                            { id: BOOK_A, series_id: S1, series_name: "甲" },
                            { id: BOOK_B, series_id: null, series_name: null },
                        ],
                    },
                ],
            },
        });
        const changes = await setBooksSeries(S1, [BOOK_A, BOOK_B, "not-a-uuid"]);
        expect(changes).toEqual([{ bookId: BOOK_B, before: { series_id: null, series_name: null }, after: { series_id: S1, series_name: "甲" } }]);
        expect(callsOf(mock.queries, "books", "in", 1)).toEqual([["id", [BOOK_B]]]);
    });

    it("deleteSeries 先把書移出系列再刪除系列", async () => {
        const mock = use({
            tables: {
                series: [{ data: { id: S1, name: "甲" } }, { data: { id: S1, name: "甲" } }, { data: null }],
                books: [{ data: [{ id: BOOK_A }] }, { data: [{ id: BOOK_A, series_id: S1, series_name: "甲" }] }, { data: null }],
            },
        });
        const result = await deleteSeries(S1);
        expect(result?.changes).toEqual([{ bookId: BOOK_A, before: { series_id: S1, series_name: "甲" }, after: { series_id: null, series_name: null } }]);
        expect(callsOf(mock.queries, "series", "delete", 1)).toHaveLength(1);
    });
});
