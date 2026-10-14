/**
 * 讀寫 sessionStorage 中的 JSON 狀態（例如作品列表的搜尋條件），
 * 讓使用者從其他頁面回來時可以還原。關掉分頁即清除。
 */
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
        // sessionStorage 不可用時略過
    }
}
