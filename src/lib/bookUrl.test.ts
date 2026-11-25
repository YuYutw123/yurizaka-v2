import { describe, expect, it } from "vitest";
import { bookPath, bookSlug, normalizeIsbn } from "./bookUrl";

describe("normalizeIsbn", () => {
    it("接受 10 碼與 13 碼，移除空白與連字號", () => {
        expect(normalizeIsbn("9786263554238")).toBe("9786263554238");
        expect(normalizeIsbn("978-626-355-423-8")).toBe("9786263554238");
        expect(normalizeIsbn(" 957267403x ")).toBe("957267403X");
    });

    it("其他內容視為無效", () => {
        expect(normalizeIsbn(null)).toBeNull();
        expect(normalizeIsbn("")).toBeNull();
        expect(normalizeIsbn("978000")).toBeNull();
        expect(normalizeIsbn("私のブルーガーネット")).toBeNull();
        expect(normalizeIsbn("97862635542X8")).toBeNull();
    });

    it("驗證檢查碼與 ISBN-13 的 978 / 979 開頭", () => {
        // 台灣的商品條碼（EAN-13，檢查碼正確但不是 ISBN）
        expect(normalizeIsbn("4711289621362")).toBeNull();
        // 最後一碼打錯
        expect(normalizeIsbn("9786263554239")).toBeNull();
        expect(normalizeIsbn("9572674031")).toBeNull();
        // 979 開頭與 ISBN-10 的 X
        expect(normalizeIsbn("9791032305690")).toBe("9791032305690");
        expect(normalizeIsbn("957267403X")).toBe("957267403X");
    });
});

describe("bookSlug / bookPath", () => {
    const id = "1a2b3c4d-0000-0000-0000-000000000000";

    it("有效的 ISBN 優先", () => {
        expect(bookPath({ isbn: "9786263554238", id })).toBe("/books/9786263554238");
    });

    it("沒有或無效的 ISBN 時用 ID 前 8 碼大寫", () => {
        expect(bookPath({ isbn: null, id })).toBe("/books/1A2B3C4D");
        expect(bookPath({ isbn: "私のブルーガーネット", id })).toBe("/books/1A2B3C4D");
    });

    it("沒有 ID 時，isbn 欄位裡的 8 碼代碼也可以用", () => {
        expect(bookSlug({ isbn: "1a2b3c4d" })).toBe("1A2B3C4D");
    });

    it("資料不足時回傳 null", () => {
        expect(bookPath({ isbn: null })).toBeNull();
        expect(bookPath({ isbn: "978000" })).toBeNull();
    });
});
