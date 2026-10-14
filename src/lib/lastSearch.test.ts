// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { getLastSearchUrl, loadSessionState, rememberSearchUrl, saveSessionState } from "./lastSearch";

describe("rememberSearchUrl / getLastSearchUrl", () => {
    it("沒有紀錄時預設回到作品列表", () => {
        expect(getLastSearchUrl()).toBe("/worklist");
    });

    it("回傳最後記住的站內搜尋網址", () => {
        rememberSearchUrl("/worklist");
        rememberSearchUrl("/explore?q=%E5%AE%89%E9%81%94");
        expect(getLastSearchUrl()).toBe("/explore?q=%E5%AE%89%E9%81%94");
    });

    it.each(["https://evil.example.com", "//evil.example.com/path", "javascript:alert(1)"])(
        "拒絕非站內網址 %s",
        (url) => {
            rememberSearchUrl(url);
            expect(getLastSearchUrl()).toBe("/worklist");
        },
    );
});

describe("loadSessionState / saveSessionState", () => {
    it("存取 JSON 狀態", () => {
        saveSessionState("worklist_search_state", { searchQuery: "百合", page: 3 });
        expect(loadSessionState<{ searchQuery: string; page: number }>("worklist_search_state")).toEqual({
            searchQuery: "百合",
            page: 3,
        });
    });

    it("沒有資料或 JSON 損毀時回傳 null", () => {
        expect(loadSessionState("missing")).toBeNull();
        window.sessionStorage.setItem("broken", "{not json");
        expect(loadSessionState("broken")).toBeNull();
    });
});
