import { describe, expect, it } from "vitest";
import { ANIME_TYPE, buildQuestions, questionMatches, questionText } from "./questions";
import { makeBook } from "./fixtures";

const books = [
    makeBook({ id: "a", types: ["漫畫"], publisher: "青文", author: "甲", publishYear: 2022, seriesId: "s1", tags: [{ name: "日常", question: "作品是以平淡的日常生活為主嗎？" }] }),
    makeBook({ id: "b", types: ["漫畫"], publisher: "尖端", author: "甲", publishYear: 2024 }),
    makeBook({ id: "c", types: ["小說"], publisher: "尖端", author: "乙", publishYear: 2024, tags: [{ name: "校園", question: "故事主要發生在學校裡嗎？" }] }),
];

describe("buildQuestions", () => {
    const ids = buildQuestions(books).map((q) => q.id);

    it("依類型、出版社、標籤、年份與系列產生題目", () => {
        expect(ids).toEqual(expect.arrayContaining(["type:漫畫", "type:小說", "publisher:青文", "publisher:尖端", "tag:校園", "year:2024", "series:1"]));
    });

    it("作者只有 1 本作品時不出題，2 本以上才出", () => {
        expect(ids).toContain("author:甲");
        expect(ids).not.toContain("author:乙");
    });

    it("最早出版的年份不出題（所有書都成立）", () => {
        expect(ids).not.toContain("year:2022");
    });

    it("沒有標籤資料時不產生標籤題", () => {
        const noTags = buildQuestions(books.map((b) => ({ ...b, tags: [] })));
        expect(noTags.some((q) => q.kind === "tag")).toBe(false);
    });

    it("對所有書都成立或都不成立的題目會被排除", () => {
        const same = [makeBook({ id: "x", types: ["漫畫"] }), makeBook({ id: "y", types: ["漫畫"] })];
        expect(buildQuestions(same).some((q) => q.kind === "type")).toBe(false);
        expect(buildQuestions(same).some((q) => q.kind === "series")).toBe(false);
    });

    it("標籤題使用 tags.question 的客製化問法", () => {
        const q = buildQuestions(books).find((x) => x.id === "tag:校園");
        expect(q && questionText(q)).toBe("故事主要發生在學校裡嗎？");
    });

    it("原作首刊年份題：只用有原作日期的書算門檻，沒有日期的書不影響", () => {
        const withOriginal = [
            makeBook({ id: "x", originalYear: 2015 }),
            makeBook({ id: "y", originalYear: 2020 }),
            makeBook({ id: "z" }),
        ];
        const ids = buildQuestions(withOriginal).map((q) => q.id);
        expect(ids).toContain("originalYear:2020");
        expect(ids).not.toContain("originalYear:2015");
    });

    it("只有動畫符合的出版社與作者題，改用「平台」「代理商」的說法", () => {
        const mixed = [
            makeBook({ id: "a1", types: [ANIME_TYPE], publisher: "動畫瘋", author: "木棉花" }),
            makeBook({ id: "a2", types: [ANIME_TYPE], publisher: "動畫瘋", author: "木棉花" }),
            makeBook({ id: "b1", types: ["漫畫"], publisher: "青文", author: "甲" }),
        ];
        const qs = buildQuestions(mixed);
        expect(questionText(qs.find((q) => q.id === "publisher:動畫瘋")!)).toContain("平台");
        expect(questionText(qs.find((q) => q.id === "author:木棉花")!)).toContain("代理");
        expect(questionText(qs.find((q) => q.id === "publisher:青文")!)).toContain("出版");
    });

    it("沒有書時不產生題目", () => {
        expect(buildQuestions([])).toEqual([]);
    });
});

describe("questionMatches / questionText", () => {
    it("年份題為「該年以後」，缺少年份的書不符合", () => {
        const q = { id: "year:2023", kind: "year" as const, value: "2023" };
        expect(questionMatches(q, books[0])).toBe(false);
        expect(questionMatches(q, books[1])).toBe(true);
        expect(questionMatches(q, makeBook({ id: "z" }))).toBe(false);
    });

    it("原作首刊年份題：沒有原作日期的書回傳 null（不適用）", () => {
        const q = { id: "originalYear:2020", kind: "originalYear" as const, value: "2020" };
        expect(questionMatches(q, makeBook({ id: "a", originalYear: 2021 }))).toBe(true);
        expect(questionMatches(q, makeBook({ id: "b", originalYear: 2019 }))).toBe(false);
        expect(questionMatches(q, makeBook({ id: "c" }))).toBeNull();
    });

    it("標籤題：完全沒有標籤資料的書回傳 null（不知道），有標籤但沒有這個標籤才是 false", () => {
        const q = { id: "tag:校園", kind: "tag" as const, value: "校園", text: "故事主要發生在學校裡嗎？" };
        const tagged = makeBook({ id: "a", tags: [{ name: "校園", question: "…" }] });
        const otherTag = makeBook({ id: "b", tags: [{ name: "日常", question: "…" }] });
        expect(questionMatches(q, tagged)).toBe(true);
        expect(questionMatches(q, otherTag)).toBe(false);
        expect(questionMatches(q, makeBook({ id: "c" }))).toBeNull();
    });

    it("系列題看有沒有 seriesId", () => {
        const q = { id: "series:1", kind: "series" as const, value: "1" };
        expect(questionMatches(q, books[0])).toBe(true);
        expect(questionMatches(q, books[1])).toBe(false);
    });

    it("題目文字帶入題目的值", () => {
        expect(questionText({ id: "publisher:青文", kind: "publisher", value: "青文" })).toContain("青文");
        expect(questionText({ id: "year:2024", kind: "year", value: "2024" })).toContain("2024");
    });
});
