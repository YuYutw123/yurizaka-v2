import { afterEach, describe, expect, it, vi } from "vitest";
import { formatBytes, formatDate, formatDateTime, getEditionBadgeColor, timeAgo } from "./utils";

describe("formatDate", () => {
    it("格式化字串與 Date", () => {
        expect(formatDate("2026-10-14T08:00:00")).toBe("2026-10-14");
        expect(formatDate(new Date(2026, 0, 2), "yyyy/MM/dd")).toBe("2026/01/02");
    });

    it("空值回傳空字串，無效日期原樣回傳", () => {
        expect(formatDate(null)).toBe("");
        expect(formatDate(undefined)).toBe("");
        expect(formatDate("not-a-date")).toBe("not-a-date");
    });
});

describe("timeAgo", () => {
    afterEach(() => vi.useRealTimers());

    it("依經過時間顯示相對時間", () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date("2026-10-14T12:00:00Z"));

        expect(timeAgo("2026-10-14T11:59:40Z")).toBe("剛剛");
        expect(timeAgo("2026-10-14T11:15:00Z")).toBe("45 分鐘前");
        expect(timeAgo("2026-10-14T07:00:00Z")).toBe("5 小時前");
        expect(timeAgo("2026-10-10T12:00:00Z")).toBe("4 天前");
        expect(timeAgo("2026-08-01T12:00:00Z")).toBe("2026-08-01");
    });
});

describe("formatBytes", () => {
    it.each([
        [0, "0 B"],
        [512, "512 B"],
        [1536, "1.5 KB"],
        [20117, "20 KB"],
        [640470, "625 KB"],
        [5 * 1024 * 1024, "5.0 MB"],
    ])("%i bytes → %s", (bytes, expected) => {
        expect(formatBytes(bytes)).toBe(expected);
    });
});

describe("getEditionBadgeColor", () => {
    it("依版本關鍵字回傳顏色", () => {
        expect(getEditionBadgeColor(null)).toBe("gray");
        expect(getEditionBadgeColor("完結版")).toBe("green");
        expect(getEditionBadgeColor("首刷限定版")).toBe("red");
        expect(getEditionBadgeColor("電子書")).toBe("cyan");
        expect(getEditionBadgeColor("一般版")).toBe("pink");
    });
});

describe("formatDateTime", () => {
    it("固定以台灣時間顯示，不受執行環境時區影響", () => {
        expect(formatDateTime("2026-06-30T16:00:00Z")).toBe("2026-07-01 00:00");
        expect(formatDateTime("2026-01-01T00:05:00+08:00")).toBe("2026-01-01 00:05");
    });

    it("空值或無法解析時回傳空字串", () => {
        expect(formatDateTime(null)).toBe("");
        expect(formatDateTime("not a date")).toBe("");
    });
});
