"use client";

import { useEffect } from "react";
import { Pagination } from "@mantine/core";
import { useWidth } from "@/hooks/useWidth";
import { IconChevronDown } from "@tabler/icons-react";
import { common as commonStr } from "@/lib/strings";

const str = commonStr.pagination;

/**
 * 與 Mantine Pagination 的頁碼按鈕相同外觀的控制項：32px 高、12px 圓角、
 * 只有邊框、沒有陰影，讓「每頁筆數」和頁碼排在一起時高度一致。
 */
const CONTROL =
    "h-8 rounded-xl border border-brand-border bg-white text-sm text-brand-text transition " +
    "focus:border-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-100 disabled:cursor-not-allowed disabled:opacity-50";

/** 頁碼按鈕尺寸（Mantine Pagination size="md"）與間距，用來計算各種顯示方式需要的寬度 */
const CONTROL_SIZE = 32;
const CONTROL_GAP = 6;
const GROUP_GAP = 16;

/** 由寬到窄嘗試的顯示方式：顯示前後頁 → 只留第一頁 / 目前頁 / 最後頁 → 再拿掉上一頁 / 下一頁箭頭 */
const LAYOUTS = [
    { siblings: 1, withControls: true },
    { siblings: 0, withControls: true },
    { siblings: 0, withControls: false },
] as const;

export type PaginationLayout = (typeof LAYOUTS)[number];

/** Mantine Pagination（boundaries=1）最多顯示的項目數（含 … ）換算成寬度 */
export function paginationWidth(totalPages: number, siblings: number, withControls: boolean): number {
    const items = Math.min(totalPages, siblings * 2 + 3 + 2) + (withControls ? 2 : 0);
    return items * CONTROL_SIZE + (items - 1) * CONTROL_GAP;
}

/**
 * 依量到的寬度選出放得下的最完整顯示方式：
 *   1. 先試「筆數＋頁碼＋每頁筆數」同一列
 *   2. 放不下時右側整組換到下一行（靠右），改用整個寬度計算
 *   3. 都放不下就用最精簡的
 * 尚未量到寬度（SSR / 第一次渲染）時先用最完整的。
 */
export function pickPaginationLayout(input: { containerWidth: number; rangeWidth: number; sizeWidth: number; totalPages: number }): PaginationLayout {
    const { containerWidth, rangeWidth, sizeWidth, totalPages } = input;
    if (containerWidth === 0) return LAYOUTS[0];
    const sizeReserved = sizeWidth ? sizeWidth + GROUP_GAP : 0;
    const fits = (available: number) => (l: PaginationLayout) => paginationWidth(totalPages, l.siblings, l.withControls) + sizeReserved <= available;
    return LAYOUTS.find(fits(containerWidth - rangeWidth - GROUP_GAP)) ?? LAYOUTS.find(fits(containerWidth)) ?? LAYOUTS[LAYOUTS.length - 1];
}

export type PaginatorProps = {
    /** 目前頁碼（從 1 開始） */
    page: number;
    /** 總筆數 */
    total: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    /** 提供時顯示「每頁 N 筆」選單；變更後應自行回到第 1 頁 */
    onPageSizeChange?: (size: number) => void;
    pageSizeOptions?: number[];
    /** 載入中時停用操作 */
    disabled?: boolean;
    className?: string;
};

/**
 * 全站統一的分頁，固定排成一列：左邊筆數，右邊頁碼與每頁筆數。
 *   第 a–b 筆，共 N 筆 ………… ‹ 1 … 4 5 6 … 12 ›  │  每頁 [20] 筆
 * 寬度不夠時依序縮減頁碼（‹ 1 … 5 … 12 › → 1 … 5 … 12），
 * 依「分頁所在容器」的實際寬度計算，所以首頁窄卡片與寬列表都適用；
 * 只有連最精簡的頁碼都放不下時（極窄的手機），右側才換到下一行並靠右。
 */
export default function Paginator({
    page,
    total,
    pageSize,
    onPageChange,
    onPageSizeChange,
    pageSizeOptions = [10, 20, 50],
    disabled = false,
    className = "",
}: PaginatorProps) {
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const current = Math.min(Math.max(1, page), totalPages);
    const [containerRef, containerWidth] = useWidth<HTMLElement>();
    const [rangeRef, rangeWidth] = useWidth<HTMLParagraphElement>();
    const [sizeRef, sizeWidth] = useWidth<HTMLDivElement>();

    const layout = pickPaginationLayout({ containerWidth, rangeWidth, sizeWidth, totalPages });

    // 頁碼超過總頁數（例如網址被改成 ?page=999，或資料變少）時自動回到最後一頁
    useEffect(() => {
        if (total > 0 && !disabled && page > totalPages) onPageChange(totalPages);
    }, [total, disabled, page, totalPages, onPageChange]);

    if (total <= 0) return null;

    const from = (current - 1) * pageSize + 1;
    const to = Math.min(current * pageSize, total);
    const multiPage = totalPages > 1;
    const sizeOptions = Array.from(new Set([...pageSizeOptions, pageSize])).sort((a, b) => a - b);
    const showSizeSelect = Boolean(onPageSizeChange) && total > Math.min(...sizeOptions);

    return (
        <div className={`mt-6 border-t border-brand-line pt-4 ${className}`}>
            <nav
                ref={containerRef}
                aria-label={str.navLabel}
                className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 text-sm text-brand-muted"
            >
                <p ref={rangeRef} className="whitespace-nowrap">
                    {str.range(from, to, total)}
                </p>

                <div className="ml-auto flex flex-wrap items-center justify-end gap-x-4 gap-y-3">
                    {multiPage && (
                        <Pagination
                            value={current}
                            onChange={onPageChange}
                            total={totalPages}
                            siblings={layout.siblings}
                            boundaries={1}
                            withControls={layout.withControls}
                            size="md"
                            gap={6}
                            disabled={disabled}
                            classNames={{
                                control:
                                    "text-sm! not-data-active:border-brand-border! not-data-active:text-brand-text! not-data-active:hover:bg-pink-50!",
                            }}
                        />
                    )}

                    {showSizeSelect && (
                        <div ref={sizeRef} className="flex items-center gap-3 whitespace-nowrap">
                            {multiPage && <span aria-hidden className="h-5 w-px bg-brand-border" />}
                            <label className="flex items-center gap-1.5">
                                {str.perPage}
                                <span className="relative">
                                    <select
                                        value={pageSize}
                                        onChange={(e) => onPageSizeChange?.(Number(e.target.value))}
                                        disabled={disabled}
                                        aria-label={`${str.perPage} N ${str.perPageSuffix}`}
                                        className={`${CONTROL} cursor-pointer appearance-none pl-3 pr-7`}
                                    >
                                        {sizeOptions.map((size) => (
                                            <option key={size} value={size}>
                                                {size}
                                            </option>
                                        ))}
                                    </select>
                                    <IconChevronDown
                                        size={14}
                                        className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-brand-soft"
                                    />
                                </span>
                                {str.perPageSuffix}
                            </label>
                        </div>
                    )}
                </div>
            </nav>
        </div>
    );
}
