import { describe, expect, it } from "vitest";
import { isBotUserAgent } from "./siteStats";

describe("isBotUserAgent", () => {
    it("一般瀏覽器不是自動化程式", () => {
        expect(isBotUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15")).toBe(false);
        expect(isBotUserAgent("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148")).toBe(false);
    });

    it("搜尋引擎、連結預覽、指令工具與沒有 User-Agent 的請求視為自動化程式", () => {
        for (const ua of ["Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)", "facebookexternalhit/1.1", "curl/8.4.0", "Mozilla/5.0 HeadlessChrome/120.0", "", null, undefined]) {
            expect(isBotUserAgent(ua)).toBe(true);
        }
    });
});
