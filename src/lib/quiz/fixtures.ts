import type { QuizBook } from "./types";

/** 測試用的書籍資料 */
export function makeBook(overrides: Partial<QuizBook> & { id: string }): QuizBook {
    return {
        isbn: null,
        title: `作品 ${overrides.id}`,
        author: null,
        publisher: null,
        publishYear: null,
        originalYear: null,
        types: [],
        tags: [],
        seriesId: null,
        imageUrl: null,
        ...overrides,
    };
}
