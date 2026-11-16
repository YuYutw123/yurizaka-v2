import { normalizeSearchTerm } from "@/lib/searchTerm";

/**
 * Google Analytics 4（gtag.js）。測量 ID 在環境變數 `NEXT_PUBLIC_GTAG_ID`（與 v1 的 `VITE_GTAG_ID` 同一個值）。
 */

declare global {
    interface Window {
        dataLayer?: unknown[];
        gtag?: (...args: unknown[]) => void;
    }
}

const MEASUREMENT_ID = /^G-[A-Z0-9]{4,20}$/;

/** 不追蹤的路徑：後台、個人設定、登入流程與 API 不是訪客瀏覽的內容，也避免把管理員自己的操作算進去 */
const UNTRACKED_PREFIXES = ["/dashboard", "/settings", "/login", "/auth", "/api"];

/**
 * 取得要使用的測量 ID；沒有設定、格式不對、或不是正式環境時回傳 null（完全不載入 gtag.js）。
 * 只在正式環境追蹤，避免本機開發與測試的瀏覽混進真實的流量資料。
 */
export function resolveMeasurementId(id: string | undefined, nodeEnv: string | undefined): string | null {
    const trimmed = id?.trim() ?? "";
    return nodeEnv === "production" && MEASUREMENT_ID.test(trimmed) ? trimmed : null;
}

/** 這個路徑要不要計入瀏覽（pathname 不含 basePath） */
export function shouldTrackPath(pathname: string | null | undefined): boolean {
    if (!pathname) return false;
    return !UNTRACKED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * 初始化 gtag：建立 dataLayer 與 gtag 函式，並送出 `js`、`config`。
 * gtag.js 載入前送出的指令會先排在 dataLayer，載入後依序處理，所以順序是 js → config → 事件。
 * 瀏覽事件由我們在換頁時自己送（send_page_view: false），Next.js 的換頁不會重新載入頁面。
 */
export function initGtag(measurementId: string): void {
    if (window.gtag) return;
    window.dataLayer = window.dataLayer ?? [];
    // gtag.js 只認 `arguments` 物件，不能改成 rest 參數或陣列
    window.gtag = function gtag() {
        // eslint-disable-next-line prefer-rest-params
        window.dataLayer?.push(arguments);
    };
    window.gtag("js", new Date());
    window.gtag("config", measurementId, { send_page_view: false });
}

/** 網址上可以送給 GA 的參數：廣告活動來源（utm_*、gclid）。其他參數（搜尋字詞、分頁、排序、可能夾帶的代碼）一律不送 */
const CAMPAIGN_PARAMS = new Set(["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id", "gclid"]);
/** 活動來源參數的值長度上限 */
const MAX_CAMPAIGN_VALUE_LENGTH = 100;

/** 從網址參數挑出可以送給 GA 的廣告活動來源，回傳排序後的查詢字串（沒有時為空字串） */
export function pickCampaignQuery(params: { get(name: string): string | null }): string {
    const out = new URLSearchParams();
    for (const key of [...CAMPAIGN_PARAMS].sort()) {
        const value = normalizeSearchTerm(params.get(key), MAX_CAMPAIGN_VALUE_LENGTH);
        if (value) out.set(key, value);
    }
    return out.toString();
}

/** 送給 GA 的頁面網址：只含來源網站、路徑與廣告活動參數，不含搜尋字詞、其他查詢參數與 # 片段 */
export function buildPageLocation(origin: string, pathname: string, campaignQuery: string): string {
    return `${origin}${pathname}${campaignQuery ? `?${campaignQuery}` : ""}`;
}

const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
/** 沒有空白的長英數字串多半是代碼或憑證（例如 token） */
const TOKEN = /[A-Za-z0-9_-]{32,}/;
const ISBN_13 = /^97[89]\d{10}$/;

/**
 * 連續（可含空白與連字號）9 碼以上的數字多半是電話、證件或信用卡號。
 * ISBN-13 是正常的書籍搜尋所以放行；ISBN-10 長得和電話號碼一樣，寧可不送。
 */
function hasLongNumber(term: string): boolean {
    return (term.match(/[\d\s-]+/g) ?? []).some((run) => {
        if (ISBN_13.test(run.replace(/[\s-]/g, ""))) return false;
        return (run.match(/\d/g) ?? []).length >= 9;
    });
}

/**
 * 整理要送給 GA 的搜尋字詞。看起來像個資（電子郵件、電話號碼）或憑證的字詞不送，回傳 null；
 * 其餘字詞經過 normalizeSearchTerm 清理並限制長度。Google 的政策禁止把個人資料送進 Analytics。
 */
export function sanitizeSearchTermForAnalytics(raw: unknown): string | null {
    const term = normalizeSearchTerm(raw);
    if (!term) return null;
    if (EMAIL.test(term) || TOKEN.test(term) || hasLongNumber(term)) return null;
    return term;
}

/** 送出一次瀏覽（page_view）；page_location 只含來源網站、路徑與廣告活動參數 */
export function trackPageView(pathname: string, campaignQuery: string = ""): void {
    window.gtag?.("event", "page_view", {
        page_path: pathname,
        page_location: buildPageLocation(window.location.origin, pathname, campaignQuery),
    });
}

/** 送出一次站內搜尋（GA4 建議事件 view_search_results），搜尋字詞放在 search_term */
export function trackSearch(pathname: string, searchTerm: string): void {
    window.gtag?.("event", "view_search_results", { search_term: searchTerm, page_path: pathname });
}
