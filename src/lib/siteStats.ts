/** 網站瀏覽人次的起始值：改版前累積的人次，新的造訪從這個數字往上加 */
export const SITE_VIEWS_BASE = 31831;

/** 記錄「這個瀏覽器已經算過一次造訪」的 cookie；存在期間內再次造訪不重複計算 */
export const VISIT_COOKIE = "yz_visited";
/** 同一位訪客多久內的重複造訪不重複計算（24 小時） */
export const VISIT_WINDOW_SECONDS = 60 * 60 * 24;

/** 在線人數用的 Supabase Realtime 頻道 */
export const ONLINE_CHANNEL = "site-online";
/** 在瀏覽器保存的匿名訪客代碼，同一個瀏覽器開多個分頁只算一人在線 */
export const VISITOR_ID_STORAGE_KEY = "yz_visitor_id";

const BOT_PATTERN = /bot|crawl|spider|slurp|preview|monitor|lighthouse|headless|curl|wget|python-requests|facebookexternalhit|whatsapp|telegram/i;

/** 搜尋引擎、連結預覽等自動化程式不計入瀏覽人次；沒有 User-Agent 也視為自動化程式 */
export function isBotUserAgent(userAgent: string | null | undefined): boolean {
    return !userAgent || BOT_PATTERN.test(userAgent);
}
