import { describe, expect, it } from "vitest";
import { MAX_SEARCH_LENGTH, buildIlikeOr, isShareSlug, normalizeSearchTerm, toFilterValue } from "./searchTerm";

describe("normalizeSearchTerm", () => {
    it("非字串視為空（網址參數可能是陣列或不存在）", () => {
        for (const value of [undefined, null, 123, ["a", "b"], {}]) expect(normalizeSearchTerm(value)).toBe("");
    });

    it("去除前後空白、合併連續空白與換行", () => {
        expect(normalizeSearchTerm("  終將   成為\n妳\t")).toBe("終將 成為 妳");
    });

    it("移除控制字元、零寬字元與雙向文字控制字元", () => {
        expect(normalizeSearchTerm("a\u0000b\u200Bc\u202Ed\u2066e\uFEFFf")).toBe("a b c d e f".replace(/ /g, " "));
        expect(normalizeSearchTerm("\u202E百合")).toBe("百合");
    });

    it("限制長度，並以字元截斷（不會切開表情符號）", () => {
        expect(Array.from(normalizeSearchTerm("字".repeat(500))).length).toBe(MAX_SEARCH_LENGTH);
        expect(normalizeSearchTerm("😀".repeat(150))).toBe("😀".repeat(MAX_SEARCH_LENGTH));
    });

    it("HTML 與腳本字元不做跳脫（輸出時由 React 跳脫），但不會被當成特殊字元處理", () => {
        expect(normalizeSearchTerm("<script>alert(1)</script>")).toBe("<script>alert(1)</script>");
    });
});

describe("toFilterValue", () => {
    it("移除會改變 PostgREST 篩選語法的字元，無法夾帶額外條件", () => {
        const attack = 'x%,share_token.ilike.a%),user_id.not.is.null,("';
        const value = toFilterValue(attack);
        expect(value).not.toMatch(/[,()"\\%_*]/);
        // 底線是 ilike 的單字元萬用字元，所以一併移除
        expect(value).toBe("x share token.ilike.a user id.not.is.null");
    });

    it("萬用字元與反斜線一律移除", () => {
        expect(toFilterValue("%%_*\\")).toBe("");
        expect(toFilterValue("50%")).toBe("50");
    });

    it("一般的書名、作者、ISBN 不受影響", () => {
        expect(toFilterValue("終將成為妳")).toBe("終將成為妳");
        expect(toFilterValue("9786263554238")).toBe("9786263554238");
        expect(toFilterValue("Don't Stop")).toBe("Don't Stop");
    });
});

describe("buildIlikeOr", () => {
    it("每個欄位各一個 ilike 條件，以逗號連接", () => {
        expect(buildIlikeOr(["title", "author"], "百合")).toBe("title.ilike.%百合%,author.ilike.%百合%");
    });

    it("清理後是空的回傳 null", () => {
        for (const raw of [undefined, "", "   ", ",(),", "%_*", ["x"]]) expect(buildIlikeOr(["title"], raw)).toBeNull();
    });

    it("攻擊字串清理後只剩一般文字，組出的條件只有預期的欄位", () => {
        const expr = buildIlikeOr(["name", "description"], "x%,id.not.is.null,users.email.ilike.a%") ?? "";
        expect(expr.split(",")).toHaveLength(2);
        expect(expr.split(",").every((part) => /^(name|description)\.ilike\.%[^,()%]*%$/.test(part))).toBe(true);
    });
});

describe("isShareSlug", () => {
    it("只接受 8 個十六進位字元", () => {
        expect(isShareSlug("ABC12345")).toBe(true);
        expect(isShareSlug("abc12345")).toBe(true);
        for (const value of ["%", "ABC1234", "ABC123456", "ABC1234%", "ABCG1234", "", undefined, 12345678]) expect(isShareSlug(value)).toBe(false);
    });
});
