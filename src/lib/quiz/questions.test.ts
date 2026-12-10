import { describe, expect, it } from "vitest";
import { buildQuestions, questionMatches, questionText } from "./questions";
import { makeBook } from "./fixtures";

const books = [
    makeBook({ id: "a", types: ["漫畫"], publisher: "青文", author: "甲", publishYear: 2022, seriesId: "s1" }),
    makeBook({ id: "b", types: ["漫畫"], publisher: "尖端", author: "甲", publishYear: 2024 }),
    makeBook({ id: "c", types: ["小說"], publisher: "尖端", author: "乙", publishYear: 2024, tags: ["校園"] }),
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
