/** 標籤與它在測驗中顯示的問法（tags.question）；沒有問法的標籤不會進到測驗 */
export type QuizTag = { name: string; question: string };

/** 測驗用的精簡書籍資料（只留出題與猜答案需要的欄位） */
export type QuizBook = {
    id: string;
    isbn: string | null;
    title: string;
    author: string | null;
    publisher: string | null;
    /** 台灣出版（上映）年份 */
    publishYear: number | null;
    /** 原作首刊年份；原創作品與尚未查證的作品為 null */
    originalYear: number | null;
    types: string[];
    tags: QuizTag[];
    seriesId: string | null;
    imageUrl: string | null;
};

/** 玩家的五種回答，對應 Akinator 的「是／可能是／不知道／可能不是／不是」 */
export type QuizAnswer = "yes" | "probably" | "unknown" | "probablyNot" | "no";

export const QUIZ_ANSWERS: readonly QuizAnswer[] = ["yes", "probably", "unknown", "probablyNot", "no"];

export type QuestionKind = "type" | "publisher" | "tag" | "author" | "year" | "originalYear" | "series";

/** id 為 `${kind}:${value}`，同一份資料下是穩定的，所以前端只要回傳 id 就能重播整場遊戲 */
export type QuizQuestion = {
    id: string;
    kind: QuestionKind;
    value: string;
    /** 客製化的完整問句（標籤的 tags.question、動畫專用說法）；沒有時依 kind 套用預設問法 */
    text?: string;
};

export type AnsweredQuestion = { questionId: string; answer: QuizAnswer };

export type QuizRequest = {
    answers: AnsweredQuestion[];
    /** 玩家已經否決的猜測 */
    rejectedBookIds: string[];
};

export type QuizGuess = {
    id: string;
    title: string;
    author: string | null;
    publisher: string | null;
    imageUrl: string | null;
    /** 站內書籍頁路徑（`/books/...`），測驗站要加上主站網址才能連過去 */
    path: string | null;
};

export type QuizStep =
    | { status: "question"; question: { id: string; text: string }; asked: number; maxQuestions: number }
    | { status: "guess"; guess: QuizGuess; asked: number }
    | { status: "giveup"; asked: number };
