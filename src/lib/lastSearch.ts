/**
 * 記住使用者最後瀏覽的搜尋列表（作品列表 / 探索搜尋），
 * 讓「我的收藏」等頁面可以回到原本的搜尋結果。只存在 sessionStorage。
 */
const LAST_SEARCH_KEY = "last_search_url";
const DEFAULT_SEARCH_URL = "/worklist";

export function rememberSearchUrl(url: string): void {
    try {
        sessionStorage.setItem(LAST_SEARCH_KEY, url);
    } catch {
        // sessionStorage 不可用時略過
    }
}

export function getLastSearchUrl(): string {
    try {
        const url = sessionStorage.getItem(LAST_SEARCH_KEY);
        // 只接受站內路徑，避免被寫入外部網址
        if (url && url.startsWith("/") && !url.startsWith("//")) return url;
    } catch {
        // ignore
    }
    return DEFAULT_SEARCH_URL;
}

/** 讀寫 sessionStorage 中的 JSON 狀態（用於還原列表的搜尋條件） */
export function loadSessionState<T>(key: string): Partial<T> | null {
    try {
        const raw = sessionStorage.getItem(key);
        return raw ? (JSON.parse(raw) as Partial<T>) : null;
    } catch {
        return null;
    }
}

export function saveSessionState<T>(key: string, state: T): void {
    try {
        sessionStorage.setItem(key, JSON.stringify(state));
    } catch {
        // ignore
    }
}
