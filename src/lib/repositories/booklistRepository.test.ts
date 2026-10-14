import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { getBooklistPreviews } from "./booklistRepository";

const item = (listId: string, image: string | null) => ({ list_id: listId, user_books: { books: { image_url: image } } });

describe("getBooklistPreviews", () => {
    beforeEach(() => {
        mockState.client = null;
    });

    it("沒有書單時不查詢資料庫", async () => {
        const mock = createSupabaseMock();
        mockState.client = mock.client;
        expect(await getBooklistPreviews([])).toEqual({});
        expect(mock.queries).toHaveLength(0);
    });

    it("每個書單各自計算書籍數量與前三張封面（不會被其他書單擠掉）", async () => {
        // 書單 A 有 20 本，書單 B 的書排在最後面 —— 舊版整批 limit 會讓 B 拿不到資料
        const rows = [
            ...Array.from({ length: 20 }, (_, i) => item("A", i % 2 === 0 ? `https://img/a${i}.jpg` : null)),
            item("B", null),
            item("B", "https://img/b1.jpg"),
        ];
        const mock = createSupabaseMock({ tables: { user_book_list_items: [{ data: rows }] } });
        mockState.client = mock.client;

        const previews = await getBooklistPreviews(["A", "B", "C"]);

        expect(previews.A).toEqual({ bookCount: 20, coverImages: ["https://img/a0.jpg", "https://img/a2.jpg", "https://img/a4.jpg"] });
        expect(previews.B).toEqual({ bookCount: 2, coverImages: ["https://img/b1.jpg"] });
        expect(previews.C).toEqual({ bookCount: 0, coverImages: [] });
        // 不可以對整批查詢下 limit
        expect(mock.queries[0].calls.map((c) => c.method)).not.toContain("limit");
    });

    it("查詢失敗時回傳空預覽而不是丟錯", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        const mock = createSupabaseMock({ tables: { user_book_list_items: [{ data: null, error: { message: "db down" } }] } });
        mockState.client = mock.client;

        expect(await getBooklistPreviews(["A"])).toEqual({ A: { bookCount: 0, coverImages: [] } });
    });
});
