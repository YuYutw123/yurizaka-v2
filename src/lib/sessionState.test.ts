// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { loadSessionState, saveSessionState } from "./sessionState";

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

    it("sessionStorage 無法使用時不丟錯", () => {
        const original = window.sessionStorage.setItem;
        window.sessionStorage.setItem = () => {
            throw new Error("QuotaExceededError");
        };
        expect(() => saveSessionState("k", { a: 1 })).not.toThrow();
        window.sessionStorage.setItem = original;
    });
});
