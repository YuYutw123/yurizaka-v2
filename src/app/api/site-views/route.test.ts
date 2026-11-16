import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    hasCookie: false,
    userAgent: "Mozilla/5.0 (Macintosh) Safari/605.1.15" as string | null,
    getSiteViewTotal: vi.fn(),
    recordSiteView: vi.fn(),
}));
vi.mock("next/headers", () => ({
    cookies: async () => ({ has: () => mocks.hasCookie }),
    headers: async () => ({ get: () => mocks.userAgent }),
}));
vi.mock("@/lib/repositories/siteViewRepository", () => ({
    getSiteViewTotal: mocks.getSiteViewTotal,
    recordSiteView: mocks.recordSiteView,
}));

import { POST } from "./route";

describe("POST /api/site-views", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.hasCookie = false;
        mocks.userAgent = "Mozilla/5.0 (Macintosh) Safari/605.1.15";
        mocks.getSiteViewTotal.mockResolvedValue(31832);
        mocks.recordSiteView.mockResolvedValue(undefined);
    });

    it("第一次造訪：記錄一次，並設定 24 小時的 cookie", async () => {
        const res = await POST();
        expect(await res.json()).toEqual({ total: 31832 });
        expect(mocks.recordSiteView).toHaveBeenCalledTimes(1);
        const cookie = res.headers.get("set-cookie") ?? "";
        expect(cookie).toContain("yz_visited=1");
        expect(cookie).toContain("Max-Age=86400");
        expect(cookie.toLowerCase()).toContain("httponly");
    });

    it("24 小時內再次造訪（cookie 還在）：不重複計算，只回傳目前人次", async () => {
        mocks.hasCookie = true;
        const res = await POST();
        expect(await res.json()).toEqual({ total: 31832 });
        expect(mocks.recordSiteView).not.toHaveBeenCalled();
        expect(res.headers.get("set-cookie")).toBeNull();
    });

    it("自動化程式不計算，也不設定 cookie", async () => {
        mocks.userAgent = "Mozilla/5.0 (compatible; Googlebot/2.1)";
        const res = await POST();
        expect(res.status).toBe(200);
        expect(mocks.recordSiteView).not.toHaveBeenCalled();
        expect(res.headers.get("set-cookie")).toBeNull();
    });

    it("記錄失敗時仍回傳人次，且不設定 cookie（下次造訪再試）", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.recordSiteView.mockRejectedValue(new Error("db down"));
        const res = await POST();
        expect(await res.json()).toEqual({ total: 31832 });
        expect(res.headers.get("set-cookie")).toBeNull();
    });

    it("連人次都查不到時回傳 500", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.hasCookie = true;
        mocks.getSiteViewTotal.mockRejectedValue(new Error("db down"));
        expect((await POST()).status).toBe(500);
    });
});
