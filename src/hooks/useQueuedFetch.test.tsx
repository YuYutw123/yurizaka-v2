// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useQueuedFetch } from "./useQueuedFetch";
import { createRequestQueue } from "@/lib/requestQueue";

function mockFetch(handler: (url: string) => Promise<Response>) {
    const fetchMock = vi.fn((input: RequestInfo | URL) => handler(String(input)));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

describe("useQueuedFetch", () => {
    it("載入中 → 取得資料", async () => {
        mockFetch(async () => json({ items: [1, 2] }));
        const queue = createRequestQueue();
        const { result } = renderHook(() => useQueuedFetch<{ items: number[] }>("/api/a", queue));

        expect(result.current).toEqual({ data: null, loading: true, error: false });
        await waitFor(() => expect(result.current.loading).toBe(false));
        expect(result.current).toEqual({ data: { items: [1, 2] }, loading: false, error: false });
    });

    it("HTTP 錯誤時 error 為 true", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        mockFetch(async () => json({ message: "x" }, 500));
        // queue 必須是穩定的參考（實際使用時是模組層級的 homeQueue）
        const queue = createRequestQueue();
        const { result } = renderHook(() => useQueuedFetch("/api/a", queue));
        await waitFor(() => expect(result.current.error).toBe(true));
        expect(result.current.loading).toBe(false);
    });

    it("共用同一個佇列的多個區塊會依序發出請求", async () => {
        const order: string[] = [];
        let inFlight = 0;
        let maxInFlight = 0;
        mockFetch(async (url) => {
            inFlight += 1;
            maxInFlight = Math.max(maxInFlight, inFlight);
            order.push(url);
            await new Promise((r) => setTimeout(r, 5));
            inFlight -= 1;
            return json({ url });
        });

        const queue = createRequestQueue();
        const a = renderHook(() => useQueuedFetch("/api/a", queue));
        const b = renderHook(() => useQueuedFetch("/api/b", queue));
        const c = renderHook(() => useQueuedFetch("/api/c", queue));

        await waitFor(() => expect(c.result.current.loading).toBe(false));
        expect(a.result.current.data).toEqual({ url: "/api/a" });
        expect(b.result.current.data).toEqual({ url: "/api/b" });
        expect(order).toEqual(["/api/a", "/api/b", "/api/c"]);
        expect(maxInFlight).toBe(1);
    });

    it("url 改變時保留舊資料並重新載入", async () => {
        mockFetch(async (url) => json({ url }));
        const queue = createRequestQueue();
        const { result, rerender } = renderHook(({ url }) => useQueuedFetch<{ url: string }>(url, queue), {
            initialProps: { url: "/api/feed?page=1" },
        });
        await waitFor(() => expect(result.current.data).toEqual({ url: "/api/feed?page=1" }));

        rerender({ url: "/api/feed?page=2" });
        expect(result.current).toMatchObject({ loading: true, data: { url: "/api/feed?page=1" } });
        await waitFor(() => expect(result.current.data).toEqual({ url: "/api/feed?page=2" }));
    });
});
