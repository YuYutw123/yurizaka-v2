import { beforeEach, describe, expect, it, vi } from "vitest";
import { callsOf, createSupabaseMock } from "../../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { getSiteViewTotal, recordSiteView } from "./siteViewRepository";
import { SITE_VIEWS_BASE } from "@/lib/siteStats";

describe("siteViewRepository", () => {
    beforeEach(() => {
        mockState.client = null;
    });

    it("瀏覽人次從 31831 開始，加上已記錄的網站造訪數（不含文章點閱）", async () => {
        expect(SITE_VIEWS_BASE).toBe(31831);
        const mock = createSupabaseMock({ tables: { views: [{ count: 12 }, { count: null }] } });
        mockState.client = mock.client;

        expect(await getSiteViewTotal()).toBe(31843);
        expect(await getSiteViewTotal()).toBe(31831);
        expect(callsOf(mock.queries, "views", "is")).toEqual([["article_id", null]]);
    });

    it("記錄造訪時不帶文章與使用者", async () => {
        const mock = createSupabaseMock({ tables: { views: [{ data: null }] } });
        mockState.client = mock.client;

        await recordSiteView();
        expect(callsOf(mock.queries, "views", "insert")).toEqual([[{ article_id: null, user_id: null }]]);
    });

    it("查詢或寫入失敗時丟出錯誤", async () => {
        const mock = createSupabaseMock({ tables: { views: [{ error: { message: "db down" } }, { error: { message: "db down" } }] } });
        mockState.client = mock.client;

        await expect(getSiteViewTotal()).rejects.toThrow("db down");
        await expect(recordSiteView()).rejects.toThrow("db down");
    });
});
