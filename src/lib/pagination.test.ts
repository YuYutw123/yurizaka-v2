import { describe, expect, it } from "vitest";
import { BLOG_PAGE_SIZE_OPTIONS, MAX_PAGE, parsePage, parsePageSize } from "./pagination";

// 網址參數可能被任意竄改，以下都必須回到安全的預設值
const MALICIOUS = [
    '<script>alert(1)</script>',
    '"><img src=x onerror=alert(1)>',
    "javascript:alert(1)",
    "1;DROP TABLE books",
    "1e3",
    "0x10",
    "Infinity",
    "NaN",
    "-5",
    "2.5",
    " ",
    "",
    "%3Cscript%3E",
];

describe("parsePage", () => {
    it("合法頁碼", () => {
        expect(parsePage("1")).toBe(1);
        expect(parsePage("13")).toBe(13);
        expect(parsePage(" 7 ")).toBe(7);
    });

    it.each(MALICIOUS)("惡意或非法輸入 %j 回到第 1 頁", (raw) => {
        expect(parsePage(raw)).toBe(1);
    });

    it("null / undefined / 0 回到第 1 頁", () => {
        expect(parsePage(null)).toBe(1);
        expect(parsePage(undefined)).toBe(1);
        expect(parsePage("0")).toBe(1);
    });

    it("超過上限時限制在 MAX_PAGE，過長的數字直接視為非法", () => {
        expect(parsePage("99999")).toBe(MAX_PAGE);
        expect(parsePage("99999999999999999999")).toBe(1);
    });
});

describe("parsePageSize", () => {
    it("只接受允許的選項", () => {
        expect(parsePageSize("20", BLOG_PAGE_SIZE_OPTIONS)).toBe(20);
        expect(parsePageSize("9999", BLOG_PAGE_SIZE_OPTIONS)).toBe(10);
        expect(parsePageSize(undefined, BLOG_PAGE_SIZE_OPTIONS)).toBe(10);
        expect(parsePageSize("12.5", [12, 24], 24)).toBe(24);
    });

    it.each(MALICIOUS)("惡意或非法輸入 %j 回到預設值", (raw) => {
        expect(parsePageSize(raw, [12, 24, 48])).toBe(12);
    });
});
