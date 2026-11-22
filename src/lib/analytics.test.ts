// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { buildPageLocation, initGtag, pickCampaignQuery, resolveMeasurementId, sanitizeSearchTermForAnalytics, shouldTrackPath, trackPageView, trackSearch } from "./analytics";

describe("resolveMeasurementId", () => {
    it("正式環境且格式正確時回傳測量 ID（去除前後空白）", () => {
        expect(resolveMeasurementId(" G-ABC123XYZ9 ", "production")).toBe("G-ABC123XYZ9");
    });

    it("沒有設定、格式不對時回傳 null", () => {
        for (const id of [undefined, "", "  ", "UA-12345-1", "G-", "g-abc123xyz9", "G-ABC 123", "G-ABC123XYZ9'); alert(1)//"]) {
            expect(resolveMeasurementId(id, "production")).toBeNull();
        }
    });

    it("不是正式環境（開發、測試）一律不啟用，避免污染流量資料", () => {
        expect(resolveMeasurementId("G-ABC123XYZ9", "development")).toBeNull();
        expect(resolveMeasurementId("G-ABC123XYZ9", "test")).toBeNull();
        expect(resolveMeasurementId("G-ABC123XYZ9", undefined)).toBeNull();
    });
});

describe("shouldTrackPath", () => {
    it("前台頁面要追蹤", () => {
        for (const path of ["/", "/worklist", "/explore", "/books/9786263554238", "/posts/hello", "/votes/73137CE8", "/booklist/ABC12345", "/explore/booklists"]) {
            expect(shouldTrackPath(path)).toBe(true);
        }
    });

    it("後台、個人設定、登入流程與 API 不追蹤（含子路徑）", () => {
        for (const path of ["/dashboard", "/dashboard/votes", "/settings", "/settings/bookmarks", "/login", "/auth/callback", "/api/books"]) {
            expect(shouldTrackPath(path)).toBe(false);
        }
    });

    it("只是開頭相似的前台路徑不會被誤判（/settings-guide 不等於 /settings）", () => {
        expect(shouldTrackPath("/settingsguide")).toBe(true);
        expect(shouldTrackPath("/login-help")).toBe(true);
    });

    it("沒有路徑時不追蹤", () => {
        expect(shouldTrackPath(null)).toBe(false);
        expect(shouldTrackPath(undefined)).toBe(false);
        expect(shouldTrackPath("")).toBe(false);
    });
});

describe("gtag", () => {
    afterEach(() => {
        delete window.gtag;
        delete window.dataLayer;
    });

    it("初始化：依序送出 js、config（關閉自動 page_view），重複呼叫只做一次", () => {
        initGtag("G-ABC123XYZ9");
        initGtag("G-ABC123XYZ9");
        const commands = (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));
        expect(commands).toHaveLength(2);
        expect(commands[0][0]).toBe("js");
        expect(commands[1]).toEqual(["config", "G-ABC123XYZ9", { send_page_view: false }]);
    });

    it("dataLayer 裡放的是 arguments 物件（gtag.js 只認這種格式）", () => {
        initGtag("G-ABC123XYZ9");
        expect(Object.prototype.toString.call(window.dataLayer?.[0])).toBe("[object Arguments]");
    });

    it("送出 page_view：page_location 只含來源網站與路徑，不含目前網址上的查詢參數與 # 片段", () => {
        initGtag("G-ABC123XYZ9");
        window.history.pushState({}, "", "/explore?q=secret-term&page=3#anchor");
        trackPageView("/explore");
        const last = Array.from((window.dataLayer ?? []).at(-1) as ArrayLike<unknown>);
        expect(last[0]).toBe("event");
        expect(last[1]).toBe("page_view");
        expect(last[2]).toEqual({ page_path: "/explore", page_location: `${window.location.origin}/explore` });
        expect(JSON.stringify(last)).not.toContain("secret-term");
        window.history.pushState({}, "", "/");
    });

    it("送出站內搜尋 view_search_results", () => {
        initGtag("G-ABC123XYZ9");
        trackSearch("/explore", "終將成為妳");
        const last = Array.from((window.dataLayer ?? []).at(-1) as ArrayLike<unknown>);
        expect(last).toEqual(["event", "view_search_results", { search_term: "終將成為妳", page_path: "/explore" }]);
    });

    it("尚未初始化時送出 page_view 不會出錯", () => {
        expect(() => trackPageView("/")).not.toThrow();
    });
});

describe("pickCampaignQuery / buildPageLocation", () => {
    it("只留下廣告活動來源參數（utm_*、gclid），其餘一律丟掉", () => {
        const params = new URLSearchParams("q=secret&page=2&token=abc123&utm_source=newsletter&utm_medium=email&gclid=XYZ&sort=title");
        expect(pickCampaignQuery(params)).toBe("gclid=XYZ&utm_medium=email&utm_source=newsletter");
    });

    it("沒有廣告活動參數時為空字串，參數值經過清理與長度限制", () => {
        expect(pickCampaignQuery(new URLSearchParams("q=a&page=2"))).toBe("");
        const long = pickCampaignQuery(new URLSearchParams(`utm_source=${"a".repeat(500)}`));
        expect(long.length).toBeLessThanOrEqual("utm_source=".length + 100);
        expect(pickCampaignQuery(new URLSearchParams("utm_source=%0A%0D%20"))).toBe("");
    });

    it("組出網址", () => {
        expect(buildPageLocation("https://yurizaka.com", "/explore", "")).toBe("https://yurizaka.com/explore");
        expect(buildPageLocation("https://yurizaka.com", "/", "utm_source=x")).toBe("https://yurizaka.com/?utm_source=x");
    });
});

describe("sanitizeSearchTermForAnalytics", () => {
    it("一般搜尋字詞保留（書名、作者、ISBN-13）", () => {
        expect(sanitizeSearchTermForAnalytics("終將成為妳")).toBe("終將成為妳");
        expect(sanitizeSearchTermForAnalytics("  仲谷鳰  ")).toBe("仲谷鳰");
        expect(sanitizeSearchTermForAnalytics("9786263554238")).toBe("9786263554238");
        expect(sanitizeSearchTermForAnalytics("978-626-355-423-8")).toBe("978-626-355-423-8");
        expect(sanitizeSearchTermForAnalytics("ISBN 9786263554238")).toBe("ISBN 9786263554238");
        expect(sanitizeSearchTermForAnalytics("2026-11-16")).toBe("2026-11-16");
    });

    it("空字詞、非字串回傳 null", () => {
        for (const value of [undefined, null, "", "   ", 123, ["a"]]) expect(sanitizeSearchTermForAnalytics(value)).toBeNull();
    });

    it("疑似個資的字詞不送：電子郵件、電話號碼與證件號碼", () => {
        for (const term of ["someone@example.com", "找 someone@example.com 的書單", "0912345678", "0912-345-678", "A123456789 0912345678", "4111 1111 1111 1111"]) {
            expect(sanitizeSearchTermForAnalytics(term), term).toBeNull();
        }
    });

    it("疑似憑證的長英數字串不送", () => {
        expect(sanitizeSearchTermForAnalytics("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9")).toBeNull();
        expect(sanitizeSearchTermForAnalytics("a".repeat(40))).toBeNull();
    });

    it("移除不可見字元並限制長度，HTML 字元原樣保留（只當成文字送出，不會被執行）", () => {
        expect(sanitizeSearchTermForAnalytics("百\u200B合\u0000")).toBe("百 合");
        expect(Array.from(sanitizeSearchTermForAnalytics("字".repeat(500)) ?? "").length).toBe(100);
        expect(sanitizeSearchTermForAnalytics("<img src=x onerror=alert(1)>")).toBe("<img src=x onerror=alert(1)>");
    });
});
