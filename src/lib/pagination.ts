/**
 * 分頁參數的解析。網址頁碼（?page=）與儲存的每頁筆數（cookie / sessionStorage）一律經過這裡：
 * 只接受整數，非法值回到預設值，原始字串絕不會被渲染或送進查詢，避免 XSS / 注入。
 */

/** 後台文章列表可選的每頁筆數（伺服器端分頁，從 cookie 讀取） */
export const BLOG_PAGE_SIZE_OPTIONS = [10, 20, 50];

/** 後台文章列表每頁筆數的 cookie（伺服器端分頁需要在伺服器讀到，但不放進網址） */
export const BLOG_PAGE_SIZE_COOKIE = "dashboard_blog_page_size";

/** 頁碼上限，避免極大的 offset 造成資料庫負擔 */
export const MAX_PAGE = 10_000;

/** 解析每頁筆數，只接受允許的選項 */
export function parsePageSize(raw: string | null | undefined, options: number[], fallback = options[0]): number {
    if (raw == null || !/^\d{1,4}$/.test(raw)) return fallback;
    const value = Number(raw);
    return options.includes(value) ? value : fallback;
}

/** 從網址參數讀取頁碼：1 ～ MAX_PAGE 的整數，其餘回到 1 */
export function parsePage(raw: string | null | undefined): number {
    if (raw == null || !/^\d{1,6}$/.test(raw.trim())) return 1;
    const value = Number(raw.trim());
    return value >= 1 ? Math.min(value, MAX_PAGE) : 1;
}
