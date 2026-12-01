import { beforeEach, describe, expect, it, vi } from "vitest";
import { createSupabaseMock } from "../../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { countPublishers, listPublishers } from "./publisherRepository";

describe("publisherRepository", () => {
    beforeEach(() => {
        mockState.client = null;
    });

    it("countPublishers 依出現次數由多到少排序，同次數依名稱，忽略空白與非字串", () => {
        expect(countPublishers(["東立", " 青文 ", "東立", "青文", "東立", "角川", null, "", "  ", 1])).toEqual([
            { name: "東立", count: 3 },
            { name: "青文", count: 2 },
            { name: "角川", count: 1 },
        ]);
    });

    it("countPublishers 連續空白視為同一個名稱", () => {
        expect(countPublishers(["尖端  出版", "尖端 出版"])).toEqual([{ name: "尖端 出版", count: 2 }]);
    });

    it("listPublishers 從書籍資料統計", async () => {
        mockState.client = createSupabaseMock({ tables: { books: [{ data: [{ publisher: "東立" }, { publisher: "青文" }, { publisher: "東立" }] }] } }).client;
        expect(await listPublishers()).toEqual([
            { name: "東立", count: 2 },
            { name: "青文", count: 1 },
        ]);
    });
});
