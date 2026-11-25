/**
 * 書籍頁的網址規則（全站唯一來源）：
 * - 有有效的 ISBN（10 或 13 碼）時用 ISBN：`/books/9786263554238`
 * - 否則用 ID 前 8 碼大寫：`/books/1A2B3C4D`
 *
 * 書籍頁會把其他寫法（小寫 ID、有 ISBN 卻用 ID）永久轉址到這個網址，
 * 確保每本書在搜尋引擎只有一個網址。
 */

type BookLike = { isbn?: string | null; id?: string | null };

/** ISBN-13：978 / 979 開頭，檢查碼為 1、3 交替加權總和是 10 的倍數（排除一般商品條碼） */
function isValidIsbn13(digits: string): boolean {
    if (!/^97[89]\d{10}$/.test(digits)) return false;
    const sum = [...digits].reduce((total, ch, i) => total + Number(ch) * (i % 2 === 0 ? 1 : 3), 0);
    return sum % 10 === 0;
}

/** ISBN-10：前 9 碼為數字，最後一碼為數字或 X（代表 10），10 到 1 加權總和是 11 的倍數 */
function isValidIsbn10(chars: string): boolean {
    if (!/^\d{9}[\dX]$/.test(chars)) return false;
    const sum = [...chars].reduce((total, ch, i) => total + (ch === "X" ? 10 : Number(ch)) * (10 - i), 0);
    return sum % 11 === 0;
}

/**
 * 清理後是有效的 ISBN 才回傳（移除空白與連字號，x 轉大寫）；否則回傳 null。
 * 會驗證檢查碼，ISBN-13 必須是 978 / 979 開頭，所以填成商品條碼（例如 471 開頭）或打錯字的值都視為無效。
 */
export function normalizeIsbn(raw: string | null | undefined): string | null {
    if (typeof raw !== "string") return null;
    const compact = raw.replace(/[\s-]/g, "").toUpperCase();
    return isValidIsbn13(compact) || isValidIsbn10(compact) ? compact : null;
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
