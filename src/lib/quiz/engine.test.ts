import { describe, expect, it } from "vitest";
import { buildQuestions } from "./questions";
import { GUESS_CONFIDENCE, MAX_GUESSES, MAX_QUESTIONS, MAX_YEAR_QUESTIONS, nextStep, pickQuestion, scoreBooks } from "./engine";
import { makeBook } from "./fixtures";
import type { QuizBook } from "./types";

const noRandom = () => 0;

/** 8 本書：2 種類型 × 2 間出版社 × 2 個年份，每個題目都能剛好把書分成兩半 */
function grid(): QuizBook[] {
    const books: QuizBook[] = [];
    for (const type of ["漫畫", "小說"]) {
        for (const publisher of ["青文", "尖端"]) {
            for (const year of [2022, 2024]) {
                books.push(makeBook({ id: `${type}-${publisher}-${year}`, types: [type], publisher, publishYear: year }));
            }
        }
    }
    return books;
}

describe("scoreBooks", () => {
    const books = grid();
    const questions = new Map(buildQuestions(books).map((q) => [q.id, q]));

    it("回答「是」讓符合的書保持原分、不符合的書大幅降權", () => {
        const scores = scoreBooks(books, questions, [{ questionId: "type:漫畫", answer: "yes" }], []);
        expect(scores[0]).toBe(1);
        expect(scores[books.findIndex((b) => b.types[0] === "小說")]).toBeCloseTo(0.1);
    });

    it("回答「不知道」不改變任何分數", () => {
        const scores = scoreBooks(books, questions, [{ questionId: "type:漫畫", answer: "unknown" }], []);
        expect(scores.every((s) => s === 1)).toBe(true);
    });

    it("同一題重複回答以最後一次為準", () => {
        const scores = scoreBooks(
            books,
            questions,
            [
                { questionId: "type:漫畫", answer: "no" },
                { questionId: "type:漫畫", answer: "yes" },
            ],
            [],
        );
        expect(scores[0]).toBe(1);
    });

    it("不存在的題目與已否決的書：前者略過、後者分數歸零", () => {
        const scores = scoreBooks(books, questions, [{ questionId: "type:不存在", answer: "no" }], [books[0].id]);
        expect(scores[0]).toBe(0);
        expect(scores[1]).toBe(1);
    });
});

describe("不適用的題目（questionMatches 回傳 null）", () => {
    const books = [
        makeBook({ id: "old", originalYear: 2010 }),
        makeBook({ id: "new", originalYear: 2024 }),
        makeBook({ id: "orig" }), // 原創作品：沒有原作首刊日期
    ];
    const questions = new Map(buildQuestions(books).map((q) => [q.id, q]));

    it("評分時不影響該書的分數", () => {
        const scores = scoreBooks(books, questions, [{ questionId: "originalYear:2024", answer: "yes" }], []);
        expect(scores[1]).toBe(1);
        expect(scores[0]).toBeCloseTo(0.1);
        expect(scores[2]).toBe(1);
    });

    it("選題時只用適用的書計算平衡度", () => {
        const picked = pickQuestion(books, [1, 1, 1], buildQuestions(books), new Set(), noRandom);
        expect(picked?.id).toBe("originalYear:2024");
    });
});

describe("pickQuestion", () => {
    it("選最能把剩下的書對半切的題目，並略過已問過的", () => {
        const books = [
            makeBook({ id: "1", types: ["漫畫"], publisher: "青文" }),
            makeBook({ id: "2", types: ["漫畫"], publisher: "尖端" }),
            makeBook({ id: "3", types: ["漫畫"], publisher: "東立" }),
            makeBook({ id: "4", types: ["小說"], publisher: "角川" }),
        ];
        const questions = buildQuestions(books);
        // 類型：漫畫 3 / 小說 1；出版社各 1。沒有完全對半的題目時，3:1 的「漫畫」最平衡
        expect(pickQuestion(books, [1, 1, 1, 1], questions, new Set(), noRandom)?.id).toBe("type:漫畫");
        expect(pickQuestion(books, [1, 1, 1, 1], questions, new Set(["type:漫畫", "type:小說"]), noRandom)?.kind).toBe("publisher");
    });

    it("年份題問滿上限後不再出年份題，改問其他題型", () => {
        const books = [
            makeBook({ id: "1", publishYear: 2010, publisher: "青文" }),
            makeBook({ id: "2", publishYear: 2014, publisher: "尖端" }),
            makeBook({ id: "3", publishYear: 2018, publisher: "尖端" }),
            makeBook({ id: "4", publishYear: 2022, publisher: "東立" }),
        ];
        const questions = buildQuestions(books);
        const yearIds = questions.filter((q) => q.kind === "year").map((q) => q.id);
        expect(yearIds.length).toBeGreaterThan(0);
        const asked = new Set(Array.from({ length: MAX_YEAR_QUESTIONS }, (_, i) => `year:fake${i}`));
        const picked = pickQuestion(books, [1, 1, 1, 1], questions, asked, noRandom);
        expect(picked?.kind).not.toBe("year");
    });

    it("所有剩餘的題目都無法區分剩下的書時回傳 null", () => {
        const books = [makeBook({ id: "1", types: ["漫畫"] }), makeBook({ id: "2", types: ["小說"] })];
        const questions = buildQuestions(books);
        // 只剩第 1 本有分數：類型題對它而言不是全中就是全不中
        expect(pickQuestion(books, [1, 0], questions, new Set(), noRandom)).toBeNull();
    });

    it("分數全為 0 時回傳 null", () => {
        const books = grid();
        expect(pickQuestion(books, books.map(() => 0), buildQuestions(books), new Set(), noRandom)).toBeNull();
    });
});

describe("nextStep", () => {
    const books = grid();

    it("遊戲剛開始回傳第一題", () => {
        const step = nextStep(books, { answers: [], rejectedBookIds: [] }, noRandom);
        expect(step.status).toBe("question");
        if (step.status === "question") {
            expect(step.asked).toBe(0);
            expect(step.maxQuestions).toBe(MAX_QUESTIONS);
            expect(step.question.text.length).toBeGreaterThan(0);
        }
    });

    it("一路照實回答後，最後會猜中那本書", () => {
        const target = books[5];
        const answers: { questionId: string; answer: "yes" | "no" }[] = [];
        let step = nextStep(books, { answers, rejectedBookIds: [] }, noRandom);
        const questionMap = new Map(buildQuestions(books).map((q) => [q.id, q]));

        for (let i = 0; i < MAX_QUESTIONS && step.status === "question"; i++) {
            const q = questionMap.get(step.question.id)!;
            const matches = q.kind === "year" ? target.publishYear! >= Number(q.value) : q.kind === "type" ? target.types.includes(q.value) : target.publisher === q.value;
            answers.push({ questionId: q.id, answer: matches ? "yes" : "no" });
            step = nextStep(books, { answers, rejectedBookIds: [] }, noRandom);
        }

        expect(step.status).toBe("guess");
        if (step.status === "guess") expect(step.guess.id).toBe(target.id);
    });

    it("猜錯後會改猜別本，不會重複猜同一本", () => {
        const small = [makeBook({ id: "a", types: ["漫畫"] }), makeBook({ id: "b", types: ["小說"] })];
        // 兩個類型題都問過，再也沒有題目可以區分：直接猜
        const answers = [
            { questionId: "type:漫畫", answer: "yes" as const },
            { questionId: "type:小說", answer: "no" as const },
        ];
        const first = nextStep(small, { answers, rejectedBookIds: [] }, noRandom);
        expect(first.status).toBe("guess");
        const firstId = first.status === "guess" ? first.guess.id : "";
        const second = nextStep(small, { answers, rejectedBookIds: [firstId] }, noRandom);
        expect(second.status).toBe("guess");
        if (second.status === "guess") expect(second.guess.id).not.toBe(firstId);
    });

    it("猜錯達上限、或所有書都被否決時認輸", () => {
        const ids = books.slice(0, MAX_GUESSES).map((b) => b.id);
        expect(nextStep(books, { answers: [], rejectedBookIds: ids }, noRandom).status).toBe("giveup");
        expect(nextStep(books.slice(0, 1), { answers: [], rejectedBookIds: [books[0].id] }, noRandom).status).toBe("giveup");
    });

    it("沒有任何書時認輸", () => {
        expect(nextStep([], { answers: [], rejectedBookIds: [] }, noRandom).status).toBe("giveup");
    });

    it("信心不足、也還沒問夠前不會猜", () => {
        expect(GUESS_CONFIDENCE).toBeGreaterThan(0.5);
        const step = nextStep(books, { answers: [{ questionId: "type:漫畫", answer: "yes" }], rejectedBookIds: [] }, noRandom);
        expect(step.status).toBe("question");
    });

    it("猜測結果附上書籍頁路徑", () => {
        const one = [makeBook({ id: "1a2b3c4d-0000", title: "唯一的書" })];
        const step = nextStep(one, { answers: [], rejectedBookIds: [] }, noRandom);
        expect(step.status).toBe("guess");
        if (step.status === "guess") expect(step.guess.path).toBe("/books/1A2B3C4D");
    });
});
