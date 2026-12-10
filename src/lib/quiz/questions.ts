import { quiz as quizStr } from "@/lib/strings";
import type { QuestionKind, QuizBook, QuizQuestion } from "./types";

/** 作者至少要有這麼多本作品才會出題，避免問到只對應一本書的冷門條件 */
const MIN_BOOKS_PER_AUTHOR = 2;

export function questionId(kind: QuestionKind, value: string): string {
    return `${kind}:${value}`;
}

export function questionMatches(question: QuizQuestion, book: QuizBook): boolean {
    switch (question.kind) {
        case "type":
            return book.types.includes(question.value);
        case "publisher":
            return book.publisher === question.value;
        case "tag":
            return book.tags.includes(question.value);
        case "author":
            return book.author === question.value;
        case "year":
            return book.publishYear !== null && book.publishYear >= Number(question.value);
        case "series":
            return book.seriesId !== null;
    }
}

export function questionText(question: QuizQuestion): string {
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
        case "series":
            return quizStr.questions.series;
    }
}

function countBy(values: Iterable<string>): Map<string, number> {
    const counts = new Map<string, number>();
    for (const value of values) counts.set(value, (counts.get(value) ?? 0) + 1);
    return counts;
}

/**
 * 依目前的書籍資料產生所有可問的題目。
 * 資料來源：類型、出版社、標籤、作者（至少 2 本）、出版年份、是否為系列作。
 * 標籤目前沒有資料時不會產生標籤題；之後補上標籤，題目就會自動出現。
 * 對所有書都成立或都不成立的題目沒有鑑別力，會被排除。
 */
export function buildQuestions(books: QuizBook[]): QuizQuestion[] {
    const candidates: QuizQuestion[] = [];

    for (const value of new Set(books.flatMap((b) => b.types))) candidates.push({ id: questionId("type", value), kind: "type", value });
    for (const value of new Set(books.flatMap((b) => (b.publisher ? [b.publisher] : [])))) {
        candidates.push({ id: questionId("publisher", value), kind: "publisher", value });
    }
    for (const value of new Set(books.flatMap((b) => b.tags))) candidates.push({ id: questionId("tag", value), kind: "tag", value });

    for (const [value, count] of countBy(books.flatMap((b) => (b.author ? [b.author] : [])))) {
        if (count >= MIN_BOOKS_PER_AUTHOR) candidates.push({ id: questionId("author", value), kind: "author", value });
    }

    // 年份題：每個出現過的年份（最早那年除外，因為一定全部成立）都是一個「X 年以後」門檻
    const years = [...new Set(books.flatMap((b) => (b.publishYear !== null ? [b.publishYear] : [])))].sort((a, b) => a - b);
    for (const year of years.slice(1)) candidates.push({ id: questionId("year", String(year)), kind: "year", value: String(year) });

    candidates.push({ id: questionId("series", "1"), kind: "series", value: "1" });

    return candidates.filter((question) => {
        const matched = books.filter((book) => questionMatches(question, book)).length;
        return matched > 0 && matched < books.length;
    });
}
