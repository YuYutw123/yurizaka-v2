"use client";

import Link from "next/link";
import React from "react";

type QueryParams = Record<string, string | number | undefined>;

type Props = {
    basePath: string;
    currentPage: number;
    totalPages: number;
    queryParams?: QueryParams;
};

function buildHref(basePath: string, page: number, params?: QueryParams) {
    const url = new URL("http://example.com" + basePath);
    const search = new URLSearchParams();
    if (params) {
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).length > 0) {
                search.set(k, String(v));
            }
        });
    }
    if (page > 1) search.set("page", String(page));
    const qs = search.toString();
    return `${basePath}${qs ? `?${qs}` : ""}`;
}

export default function PaginationControls({ basePath, currentPage, totalPages, queryParams }: Props) {
    if (totalPages <= 1) return null;

    const pages: number[] = [];
    const start = Math.max(1, currentPage - 2);
    const end = Math.min(totalPages, currentPage + 2);
    for (let p = start; p <= end; p++) pages.push(p);

    return (
        <nav className="flex items-center justify-center gap-2 mt-4" aria-label="pagination">
            <Link
                href={buildHref(basePath, Math.max(1, currentPage - 1), queryParams)}
                className={`px-3 py-1 rounded-md border ${currentPage === 1 ? "opacity-50 pointer-events-none" : ""}`}
            >
                上一頁
            </Link>

            {start > 1 && (
                <Link href={buildHref(basePath, 1, queryParams)} className="px-3 py-1 rounded-md border">
                    1
                </Link>
            )}

            {start > 2 && <span className="px-2">…</span>}

            {pages.map((p) => (
                <Link
                    key={p}
                    href={buildHref(basePath, p, queryParams)}
                    className={`px-3 py-1 rounded-md border ${p === currentPage ? "bg-pale-900 text-white" : ""}`}
                >
                    {p}
                </Link>
            ))}

            {end < totalPages - 1 && <span className="px-2">…</span>}

            {end < totalPages && (
                <Link href={buildHref(basePath, totalPages, queryParams)} className="px-3 py-1 rounded-md border">
                    {totalPages}
                </Link>
            )}

            <Link
                href={buildHref(basePath, Math.min(totalPages, currentPage + 1), queryParams)}
                className={`px-3 py-1 rounded-md border ${currentPage === totalPages ? "opacity-50 pointer-events-none" : ""}`}
            >
                下一頁
            </Link>
        </nav>
    );
}
