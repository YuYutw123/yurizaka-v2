/**
 * 書籍頁的網址規則（全站唯一來源）：
 * - 有有效的 ISBN（10 或 13 碼）時用 ISBN：`/books/9786263554238`
 * - 否則用 ID 前 8 碼大寫：`/books/1A2B3C4D`
 *
 * 書籍頁會把其他寫法（小寫 ID、有 ISBN 卻用 ID）永久轉址到這個網址，
 * 確保每本書在搜尋引擎只有一個網址。
 */

type BookLike = { isbn?: string | null; id?: string | null };

/** 清理後是有效的 ISBN 才回傳（移除空白與連字號，x 轉大寫）；否則回傳 null */
export function normalizeIsbn(raw: string | null | undefined): string | null {
    if (typeof raw !== "string") return null;
    const compact = raw.replace(/[\s-]/g, "").toUpperCase();
    return /^\d{13}$/.test(compact) || /^\d{9}[\dX]$/.test(compact) ? compact : null;
}

/** 已經是 8 碼 ID 代碼（部分 API 會把代碼放在 isbn 欄位）時，轉成大寫 */
function asIdToken(value: string | null | undefined): string | null {
    return typeof value === "string" && /^[0-9a-fA-F]{8}$/.test(value) ? value.toUpperCase() : null;
}

/** 書籍頁網址的最後一段；資料不足以組出網址時回傳 null */
export function bookSlug(book: BookLike): string | null {
    const isbn = normalizeIsbn(book.isbn);
    if (isbn) return isbn;
    if (book.id) return book.id.slice(0, 8).toUpperCase();
    return asIdToken(book.isbn);
}

/** 書籍頁的站內路徑；無法組出時回傳 null（呼叫端自行決定不顯示連結或改連作品列表） */
export function bookPath(book: BookLike): string | null {
    const slug = bookSlug(book);
    return slug ? `/books/${slug}` : null;
}
