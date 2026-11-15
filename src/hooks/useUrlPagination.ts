"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { parsePage, parsePageSize } from "@/lib/pagination";
import { loadSessionState, saveSessionState } from "@/lib/sessionState";

type UrlPaginationOptions = {
    pageSizeOptions: number[];
    defaultPageSize?: number;
    /** 提供時把每頁筆數記在 sessionStorage，重新整理或返回時保留（不放進網址） */
    sizeStorageKey?: string;
    /** 同一頁有多組分頁時可改用不同的參數名稱 */
    pageKey?: string;
};

/** 舊版曾把每頁筆數放在網址，換頁時順手移除 */
const LEGACY_SIZE_KEY = "size";

/**
 * 頁碼同步到網址（?page=3），重新整理、上一頁、分享連結都會停在同一頁；
 * 每頁筆數只存在元件狀態（可選擇記在 sessionStorage），不放進網址。
 * 網址頁碼一律經過 parsePage 驗證，被竄改成任意字串也只會回到第 1 頁。
 */
export function useUrlPagination({ pageSizeOptions, defaultPageSize = pageSizeOptions[0], sizeStorageKey, pageKey = "page" }: UrlPaginationOptions) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const page = parsePage(searchParams.get(pageKey));
    const [pageSize, setPageSizeState] = useState(defaultPageSize);

    // sessionStorage 只能在瀏覽器讀取，掛載後再還原，避免 SSR 與 hydration 不一致
    useEffect(() => {
        if (!sizeStorageKey) return;
        const saved = loadSessionState<{ size: number }>(sizeStorageKey)?.size;
        if (saved !== undefined) setPageSizeState(parsePageSize(String(saved), pageSizeOptions, defaultPageSize));
        // 只在掛載時還原一次
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sizeStorageKey]);

    const setPage = useCallback(
        (value: number) => {
            const params = new URLSearchParams(searchParams.toString());
            params.delete(LEGACY_SIZE_KEY);
            const next = parsePage(String(value));
            if (next === 1) params.delete(pageKey);
            else params.set(pageKey, String(next));
            const query = params.toString();
            router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
        },
        [router, pathname, searchParams, pageKey],
    );

    /** 變更每頁筆數時一併回到第 1 頁 */
    const setPageSize = useCallback(
        (value: number) => {
            const next = parsePageSize(String(value), pageSizeOptions, defaultPageSize);
            setPageSizeState(next);
            if (sizeStorageKey) saveSessionState(sizeStorageKey, { size: next });
            setPage(1);
        },
        [pageSizeOptions, defaultPageSize, sizeStorageKey, setPage],
    );

    return { page, pageSize, setPage, setPageSize };
}
