"use client";

import { useEffect, useState } from "react";
import type { RequestQueue } from "@/lib/requestQueue";

type QueuedFetchState<T> = {
    data: T | null;
    loading: boolean;
    error: boolean;
};

/**
 * 透過共用的 RequestQueue 抓取 JSON，讓同一頁的多個區塊依序發出請求而非同時發出。
 * url 改變時會取消尚未完成的舊請求；重新載入期間保留上一次的 data。
 */
export function useQueuedFetch<T>(url: string, queue: RequestQueue): QueuedFetchState<T> {
    const [state, setState] = useState<QueuedFetchState<T>>({ data: null, loading: true, error: false });

    useEffect(() => {
        const controller = new AbortController();
        setState((prev) => ({ ...prev, loading: true, error: false }));

        queue(async (signal) => {
            const res = await fetch(url, { signal, cache: "no-store" });
            if (!res.ok) throw new Error(`Request failed: ${res.status}`);
            return (await res.json()) as T;
        }, controller.signal)
            .then((data) => {
                if (!controller.signal.aborted) setState({ data, loading: false, error: false });
            })
            .catch((err) => {
                if (controller.signal.aborted) return;
                console.error(`Failed to fetch ${url}:`, err);
                setState((prev) => ({ ...prev, loading: false, error: true }));
            });

        return () => controller.abort();
    }, [url, queue]);

    return state;
}
