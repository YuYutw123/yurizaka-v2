"use client";

import { useCallback, useEffect, useState } from "react";
import { PAGE_LIMIT } from "./types";

type AdminListOptions = {
    /** 例如 /api/admin/users */
    endpoint: string;
    /** 回應 JSON 中陣列所在的 key，例如 "users" */
    dataKey: string;
    page: number;
    /** 格式為 `${field}_asc` 或 `${field}_desc` */
    sort: string;
    search?: string;
    /** 每頁筆數，預設 PAGE_LIMIT */
    pageSize?: number;
    /** 分頁未啟用時不發請求，保留既有資料 */
    enabled: boolean;
};

export function useAdminList<T>({ endpoint, dataKey, page, sort, search, pageSize = PAGE_LIMIT, enabled }: AdminListOptions) {
    const [items, setItems] = useState<T[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);

    const refetch = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: String(pageSize),
                sortBy: sort.replace(/_(asc|desc)$/, ""),
                sortOrder: sort.endsWith("_asc") ? "asc" : "desc",
            });
            if (search !== undefined) params.set("search", search);

            const res = await fetch(`${endpoint}?${params.toString()}`);
            if (res.ok) {
                const data = await res.json();
                setItems(data[dataKey] || []);
                setTotal(data.total || 0);
            }
        } finally {
            setLoading(false);
        }
    }, [endpoint, dataKey, page, sort, search, pageSize]);

    useEffect(() => {
        if (enabled) void refetch();
    }, [enabled, refetch]);

    return { items, total, loading, refetch };
}

/** 從 API 錯誤回應取出可顯示的訊息 */
export async function readApiError(res: Response): Promise<string | null> {
    const body = await res.json().catch(() => null);
    return body?.message || body?.error || null;
}
