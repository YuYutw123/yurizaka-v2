// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

const nav = vi.hoisted(() => ({ search: "", replace: vi.fn() }));
vi.mock("next/navigation", () => ({
    useRouter: () => ({ replace: nav.replace }),
    usePathname: () => "/worklist",
    useSearchParams: () => new URLSearchParams(nav.search),
}));

import { useUrlPagination } from "./useUrlPagination";

const OPTIONS = [12, 24, 48];
const render = (sizeStorageKey?: string) => renderHook(() => useUrlPagination({ pageSizeOptions: OPTIONS, sizeStorageKey }));

describe("useUrlPagination", () => {
    beforeEach(() => {
        nav.search = "";
        nav.replace.mockClear();
    });

    it("從網址讀取頁碼；每頁筆數不從網址讀取", () => {
        nav.search = "page=13&size=48&q=keep";
        expect(render().result.current).toMatchObject({ page: 13, pageSize: 12 });
    });

    it("網址頁碼被竄改成惡意字串時回到第 1 頁", () => {
        nav.search = `page=${encodeURIComponent("<script>alert(1)</script>")}`;
        expect(render().result.current.page).toBe(1);
    });

    it("換頁時只更新 page，保留其他參數並移除舊版的 size，不捲動頁面", () => {
        nav.search = "q=%E7%99%BE%E5%90%88&size=24";
        const { result } = render();
        act(() => result.current.setPage(5));
        expect(nav.replace).toHaveBeenCalledWith("/worklist?q=%E7%99%BE%E5%90%88&page=5", { scroll: false });
    });

    it("回到第 1 頁時從網址移除 page", () => {
        nav.search = "page=3";
        const { result } = render();
        act(() => result.current.setPage(1));
        expect(nav.replace).toHaveBeenCalledWith("/worklist", { scroll: false });
    });

    it("寫入網址前同樣經過驗證", () => {
        const { result } = render();
        act(() => result.current.setPage(-3));
        expect(nav.replace).toHaveBeenCalledWith("/worklist", { scroll: false });
    });

    it("變更每頁筆數：只更新元件狀態並回到第 1 頁，網址不含 size", () => {
        nav.search = "page=4";
        const { result } = render();
        act(() => result.current.setPageSize(48));
        expect(result.current.pageSize).toBe(48);
        expect(nav.replace).toHaveBeenCalledWith("/worklist", { scroll: false });
    });

    it("不在選項內的每頁筆數會被忽略", () => {
        const { result } = render();
        act(() => result.current.setPageSize(999));
        expect(result.current.pageSize).toBe(12);
    });

    it("有 sizeStorageKey 時把每頁筆數記在 sessionStorage，下次掛載時還原", async () => {
        const first = render("list_size");
        act(() => first.result.current.setPageSize(24));
        first.unmount();

        const second = render("list_size");
        await waitFor(() => expect(second.result.current.pageSize).toBe(24));
    });

    it("sessionStorage 被竄改成非法值時使用預設筆數", async () => {
        window.sessionStorage.setItem("list_size", JSON.stringify({ size: "<img onerror=alert(1)>" }));
        const { result } = render("list_size");
        await waitFor(() => expect(result.current.pageSize).toBe(12));
    });
});
