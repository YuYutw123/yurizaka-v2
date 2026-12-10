import { quiz as quizStr } from "@/lib/strings";
import type { QuestionKind, QuizBook, QuizQuestion } from "./types";

/** 作者至少要有這麼多本作品才會出題，避免問到只對應一本書的冷門條件 */
const MIN_BOOKS_PER_AUTHOR = 2;

/** 中文代理動畫：publisher 欄是觀看平台、author 欄是代理商，題目要用不同說法 */
export const ANIME_TYPE = "中文代理動畫";

const isAnime = (book: QuizBook) => book.types.includes(ANIME_TYPE);

export function questionId(kind: QuestionKind, value: string): string {
    return `${kind}:${value}`;
}

/**
 * 這本書符合題目嗎？回傳 null 代表「這題不適用於這本書」（例如原創作品沒有原作首刊日期），
 * 不論玩家怎麼回答都不該影響這本書的分數。
 */
export function questionMatches(question: QuizQuestion, book: QuizBook): boolean | null {
    switch (question.kind) {
        case "type":
            return book.types.includes(question.value);
        case "publisher":
            return book.publisher === question.value;
        case "tag":
            // 還沒有任何標籤資料的作品：不知道有沒有這個特徵，視為不適用，免得被當成「沒有」而扣分
            return book.tags.length === 0 ? null : book.tags.some((tag) => tag.name === question.value);
        case "author":
            return book.author === question.value;
        case "year":
            return book.publishYear !== null && book.publishYear >= Number(question.value);
        case "originalYear":
            return book.originalYear === null ? null : book.originalYear >= Number(question.value);
        case "series":
            return book.seriesId !== null;
    }
}

export function questionText(question: QuizQuestion): string {
    if (question.text) return question.text;
    switch (question.kind) {
        case "type":
            return quizStr.questions.type(question.value);
        case "publisher":
            return quizStr.questions.publisher(question.value);
        case "tag":
            return quizStr.questions.tag(question.value);
        case "author":
            return quizStr.questions.author(question.value);
        case "year":
            return quizStr.questions.year(question.value);
        case "originalYear":
            return quizStr.questions.originalYear(question.value);
        case "series":
            return quizStr.questions.series;
    }
}

function countBy(values: Iterable<string>): Map<string, number> {
    const counts = new Map<string, number>();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    return counts;
}

/** 每個年份（最早那年除外，因為一定全部成立）都是一個「X 年以後」門檻 */
function yearThresholds(years: (number | null)[]): string[] {
    const distinct = [...new Set(years.filter((y): y is number => y !== null))].sort((a, b) => a - b);
    return distinct.slice(1).map(String);
}

/**
 * 依目前的書籍資料產生所有可問的題目。
 * 資料來源：類型、出版社、標籤（用 tags.question 的客製化問法）、作者（至少 2 本）、
 * 台灣出版年份、原作首刊年份、是否為系列作。
 * 對所有適用的書都成立或都不成立的題目沒有鑑別力，會被排除。
 */
export function buildQuestions(books: QuizBook[]): QuizQuestion[] {
    const candidates: QuizQuestion[] = [];

    for (const value of new Set(books.flatMap((b) => b.types))) candidates.push({ id: questionId("type", value), kind: "type", value });
    for (const value of new Set(books.flatMap((b) => (b.publisher ? [b.publisher] : [])))) {
        candidates.push({ id: questionId("publisher", value), kind: "publisher", value });
    }

    const tagQuestions = new Map<string, string>();
    for (const tag of books.flatMap((b) => b.tags)) if (!tagQuestions.has(tag.name)) tagQuestions.set(tag.name, tag.question);
    for (const [value, text] of tagQuestions) candidates.push({ id: questionId("tag", value), kind: "tag", value, text });

    for (const [value, count] of countBy(books.flatMap((b) => (b.author ? [b.author] : [])))) {
        if (count >= MIN_BOOKS_PER_AUTHOR) candidates.push({ id: questionId("author", value), kind: "author", value });
    }

    for (const value of yearThresholds(books.map((b) => b.publishYear))) candidates.push({ id: questionId("year", value), kind: "year", value });
    for (const value of yearThresholds(books.map((b) => b.originalYear))) {
        candidates.push({ id: questionId("originalYear", value), kind: "originalYear", value });
    }

    candidates.push({ id: questionId("series", "1"), kind: "series", value: "1" });

    return candidates.flatMap((question) => {
        let applicable = 0;
        const matched: QuizBook[] = [];
        for (const book of books) {
            const result = questionMatches(question, book);
            if (result === null) continue;
            applicable += 1;
            if (result) matched.push(book);
        }
        if (matched.length === 0 || matched.length === applicable) return [];

        // 只有動畫符合的出版社／作者題，改用「平台」「代理商」的說法
        if (matched.every(isAnime)) {
            if (question.kind === "publisher") return [{ ...question, text: quizStr.questions.platform(question.value) }];
            if (question.kind === "author") return [{ ...question, text: quizStr.questions.agent(question.value) }];
        }
        return [question];
    });
}
