// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";

const nav = vi.hoisted(() => ({ pathname: "/", search: "" }));
vi.mock("next/navigation", () => ({
    usePathname: () => nav.pathname,
    useSearchParams: () => new URLSearchParams(nav.search),
}));
// 測試用替身：只記錄 src，不真的載入外部腳本（用 data-src，避免被當成同步腳本）
vi.mock("next/script", () => ({ default: ({ src }: { src: string }) => <span data-script-src={src} /> }));

import GoogleAnalytics from "./GoogleAnalytics";

const ID = "G-ABC123XYZ9";
const commands = () => (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));
const searches = () => commands().filter((c) => c[0] === "event" && c[1] === "view_search_results").map((c) => (c[2] as { search_term: string }).search_term);
const pageViews = () => commands().filter((c) => c[0] === "event" && c[1] === "page_view").map((c) => (c[2] as { page_path: string }).page_path);

describe("GoogleAnalytics", () => {
    beforeEach(() => {
        nav.pathname = "/";
        nav.search = "";
    });
    afterEach(() => {
        cleanup();
        delete window.gtag;
        delete window.dataLayer;
    });

    it("沒有測量 ID（未設定或非正式環境）時什麼都不載入、不送出", () => {
        const { container } = render(<GoogleAnalytics measurementId={null} />);
        expect(container.querySelector("[data-script-src]")).toBeNull();
        expect(window.dataLayer).toBeUndefined();
    });

    it("載入 gtag.js 並送出第一次瀏覽（順序：js → config → page_view）", () => {
        nav.pathname = "/explore";
        const { container } = render(<GoogleAnalytics measurementId={ID} />);
        expect(container.querySelector("[data-script-src]")?.getAttribute("data-script-src")).toBe(`https://www.googletagmanager.com/gtag/js?id=${ID}`);
        expect(commands().map((c) => c[0])).toEqual(["js", "config", "event"]);
        expect(pageViews()).toEqual(["/explore"]);
    });

    it("換頁時再送一次瀏覽，同一頁重新渲染不重複送", () => {
        nav.pathname = "/";
        const { rerender } = render(<GoogleAnalytics measurementId={ID} />);
        rerender(<GoogleAnalytics measurementId={ID} />);
        expect(pageViews()).toEqual(["/"]);

        nav.pathname = "/worklist";
        rerender(<GoogleAnalytics measurementId={ID} />);
        expect(pageViews()).toEqual(["/", "/worklist"]);
    });

    it("後台、個人設定、登入頁不送出瀏覽，回到前台才送", () => {
        nav.pathname = "/dashboard/votes";
        const { rerender } = render(<GoogleAnalytics measurementId={ID} />);
        expect(pageViews()).toEqual([]);

        nav.pathname = "/settings/bookmarks";
        rerender(<GoogleAnalytics measurementId={ID} />);
        expect(pageViews()).toEqual([]);

        nav.pathname = "/explore";
        rerender(<GoogleAnalytics measurementId={ID} />);
        expect(pageViews()).toEqual(["/explore"]);
    });

    it("站內搜尋：搜尋字詞用 view_search_results 送出，page_view 的網址不含搜尋字詞", () => {
        nav.pathname = "/explore";
        nav.search = "q=%E7%B5%82%E5%B0%87";
        render(<GoogleAnalytics measurementId={ID} />);
        expect(searches()).toEqual(["終將"]);
        const view = commands().find((c) => c[1] === "page_view");
        expect(view?.[2]).toMatchObject({ page_path: "/explore", page_location: `${window.location.origin}/explore` });
        expect(JSON.stringify(commands())).not.toContain("q=");
        // 順序：瀏覽先、搜尋後
        expect(commands().map((c) => (c[0] === "event" ? c[1] : c[0]))).toEqual(["js", "config", "page_view", "view_search_results"]);
    });

    it("同一頁再搜尋別的字詞：只多送一次搜尋，不重複送瀏覽", () => {
        nav.pathname = "/explore";
        nav.search = "q=aaa";
        const { rerender } = render(<GoogleAnalytics measurementId={ID} />);
        nav.search = "q=bbb";
        rerender(<GoogleAnalytics measurementId={ID} />);
        expect(searches()).toEqual(["aaa", "bbb"]);
        expect(pageViews()).toEqual(["/explore"]);
    });

    it("疑似個資的搜尋字詞不送，頁面瀏覽照常送出", () => {
        nav.pathname = "/explore";
        nav.search = "q=someone%40example.com";
        render(<GoogleAnalytics measurementId={ID} />);
        expect(searches()).toEqual([]);
        expect(pageViews()).toEqual(["/explore"]);
        expect(JSON.stringify(commands())).not.toContain("someone");
    });

    it("廣告活動參數（utm_*）會帶進 page_location，其他查詢參數不會", () => {
        nav.pathname = "/";
        nav.search = "utm_source=newsletter&token=abc&page=2";
        render(<GoogleAnalytics measurementId={ID} />);
        const view = commands().find((c) => c[1] === "page_view");
        expect((view?.[2] as { page_location: string }).page_location).toBe(`${window.location.origin}/?utm_source=newsletter`);
    });

    it("後台與個人設定頁就算網址有搜尋字詞也不送出任何搜尋", () => {
        nav.pathname = "/dashboard/blog";
        nav.search = "q=draft";
        render(<GoogleAnalytics measurementId={ID} />);
        expect(searches()).toEqual([]);
        expect(window.dataLayer).toBeUndefined();
    });
});
