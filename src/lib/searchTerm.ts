/**
 * 使用者輸入的搜尋字詞處理。網址參數與 API 參數都是不可信的輸入，
 * 進入資料庫篩選（PostgREST 的 or() 字串）或送給外部服務（Google Analytics）之前，一律經過這裡。
 */

/** 搜尋字詞長度上限（以字元計）；超過的部分直接截掉 */
export const MAX_SEARCH_LENGTH = 100;

// 控制字元、零寬字元、雙向文字控制字元（可用來偽裝顯示內容）
const INVISIBLE_CHARS = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g;

/**
 * PostgREST 的 or() 以字串組成篩選條件：`,` 與 `()` 會改變條件的結構（可以夾帶額外的篩選條件、
 * 查詢其他欄位來推測資料），引號與反斜線是跳脫字元，`%` `_` `*` 是 ilike 的萬用字元（可讓查詢掃過整張表）。
 */
const FILTER_SYNTAX_CHARS = /[,()"\\%_*]/g;

/** 清理搜尋字詞：非字串視為空、移除不可見字元、空白合併、去除前後空白、限制長度 */
export function normalizeSearchTerm(raw: unknown, maxLength: number = MAX_SEARCH_LENGTH): string {
    if (typeof raw !== "string") return "";
    const cleaned = raw.replace(INVISIBLE_CHARS, " ").replace(/\s+/g, " ").trim();
    // 以字元（code point）截斷，不會把表情符號等字元從中間切開
    return Array.from(cleaned).slice(0, maxLength).join("").trim();
}

/** 可以安全放進 PostgREST 篩選字串的搜尋字詞：在 normalizeSearchTerm 之外，再移除會改變篩選語法或萬用字元的字元 */
export function toFilterValue(raw: unknown, maxLength: number = MAX_SEARCH_LENGTH): string {
    return normalizeSearchTerm(raw, maxLength).replace(FILTER_SYNTAX_CHARS, " ").replace(/\s+/g, " ").trim();
}

/**
 * 組出 `col1.ilike.%字詞%,col2.ilike.%字詞%` 供 `.or()` 使用。
 * 字詞清理後是空的就回傳 null（呼叫端不要加篩選）。columns 必須是程式裡寫死的欄位名稱，不可來自使用者輸入。
 */
export function buildIlikeOr(columns: readonly string[], raw: unknown): string | null {
    const value = toFilterValue(raw);
    return value ? columns.map((column) => `${column}.ilike.%${value}%`).join(",") : null;
}

/** 書單分享網址的代碼：share_token 的前 8 碼（十六進位） */
const SHARE_SLUG = /^[0-9a-f]{8}$/i;

export function isShareSlug(value: unknown): value is string {
    return typeof value === "string" && SHARE_SLUG.test(value);
}
