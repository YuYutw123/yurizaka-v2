import { bookPath } from "@/lib/bookUrl";
import { buildQuestions, questionMatches, questionText } from "./questions";
import type { QuizAnswer, QuizBook, QuizQuestion, QuizRequest, QuizStep } from "./types";

/** 問到這麼多題還沒把握就直接猜 */
export const MAX_QUESTIONS = 20;
/** 至少問這麼多題才會猜，避免剛開始就用單薄的線索亂猜 */
export const MIN_QUESTIONS_BEFORE_GUESS = 3;
/** 最高分的書佔全部分數的比例超過這個值就猜 */
export const GUESS_CONFIDENCE = 0.6;
/** 猜錯這麼多次就認輸 */
export const MAX_GUESSES = 3;

/**
 * 每種回答對「符合題目」與「不符合題目」的書的分數乘數。
 * 不符合時不是直接歸零而是降權，玩家答錯一題還有機會猜到。
 */
const ANSWER_FACTORS: Record<QuizAnswer, { match: number; miss: number }> = {
    yes: { match: 1, miss: 0.1 },
    probably: { match: 1, miss: 0.5 },
    unknown: { match: 1, miss: 1 },
    probablyNot: { match: 0.5, miss: 1 },
    no: { match: 0.1, miss: 1 },
};

/** 年份題（台灣出版年份、原作首刊年份）每場最多問這麼多題；只靠年份二分法會讓遊戲變得很無聊 */
export const MAX_YEAR_QUESTIONS = 6;
/** 同一種題型每多問一次，下一題同類型的吸引力乘上這個係數，讓題目種類輪流出現 */
const REPEAT_KIND_PENALTY = 0.9;
const YEAR_KINDS = new Set(["year", "originalYear"]);

const kindOf = (questionId: string) => questionId.split(":")[0];

/** 差距在這個範圍內的題目視為一樣好，從中隨機挑，避免每場都從同一題開始 */
const TIE_TOLERANCE = 0.02;

/** 依玩家的回答與否決的猜測，算出每本書目前的分數（順序同 books） */
export function scoreBooks(
    books: QuizBook[],
    questions: Map<string, QuizQuestion>,
    answers: QuizRequest["answers"],
    rejectedBookIds: string[],
): number[] {
    // 同一題重複回答時以最後一次為準；已經不存在的題目（資料有變動）直接略過
    const latest = new Map<string, QuizAnswer>();
    for (const { questionId, answer } of answers) {
        if (questions.has(questionId)) latest.set(questionId, answer);
    }
    const rejected = new Set(rejectedBookIds);

    return books.map((book) => {
        if (rejected.has(book.id)) return 0;
        let score = 1;
        for (const [id, answer] of latest) {
            const matches = questionMatches(questions.get(id)!, book);
            if (matches === null) continue; // 題目不適用於這本書：不影響分數
            const factor = ANSWER_FACTORS[answer];
            score *= matches ? factor.match : factor.miss;
        }
        return score;
    });
}

/**
 * 挑下一題：選「剩下的書（依分數加權）符合比例最接近一半」的題目，
 * 不論答案是或否，都能最大幅度縮小範圍。沒有任何題目能再區分時回傳 null。
 */
export function pickQuestion(
    books: QuizBook[],
    scores: number[],
    questions: QuizQuestion[],
    askedIds: Set<string>,
    random: () => number = Math.random,
): QuizQuestion | null {
    if (scores.every((s) => s <= 0)) return null;

    const askedByKind = new Map<string, number>();
    for (const id of askedIds) askedByKind.set(kindOf(id), (askedByKind.get(kindOf(id)) ?? 0) + 1);
    const askedYears = [...askedByKind].reduce((sum, [kind, n]) => sum + (YEAR_KINDS.has(kind) ? n : 0), 0);

    const ranked: { question: QuizQuestion; balance: number }[] = [];
    for (const question of questions) {
        if (askedIds.has(question.id)) continue;
        if (YEAR_KINDS.has(question.kind) && askedYears >= MAX_YEAR_QUESTIONS) continue;
        // 只計算「這題適用」的書；不適用的書（例如原創作品對原作首刊年份題）不影響平衡度
        let matched = 0;
        let applicable = 0;
        books.forEach((book, i) => {
            const result = questionMatches(question, book);
            if (result === null) return;
            applicable += scores[i];
            if (result) matched += scores[i];
        });
        if (applicable <= 0) continue;
        const ratio = matched / applicable;
        if (ratio <= 0 || ratio >= 1) continue; // 對剩下的書沒有區分力
        const repeats = askedByKind.get(question.kind) ?? 0;
        ranked.push({ question, balance: (1 - Math.abs(2 * ratio - 1)) * REPEAT_KIND_PENALTY ** repeats });
    }
    if (ranked.length === 0) return null;

    const best = Math.max(...ranked.map((r) => r.balance));
    const top = ranked.filter((r) => best - r.balance <= TIE_TOLERANCE);
    return top[Math.min(top.length - 1, Math.floor(random() * top.length))].question;
}

/** 依玩家目前為止的回答，決定下一步：繼續問、猜答案，或認輸 */
export function nextStep(books: QuizBook[], request: QuizRequest, random: () => number = Math.random): QuizStep {
    const questions = buildQuestions(books);
    const questionMap = new Map(questions.map((q) => [q.id, q]));
    const scores = scoreBooks(books, questionMap, request.answers, request.rejectedBookIds);
    const asked = new Set(request.answers.map((a) => a.questionId).filter((id) => questionMap.has(id)));
    const total = scores.reduce((sum, s) => sum + s, 0);

    if (total <= 0 || request.rejectedBookIds.length >= MAX_GUESSES) {
        return { status: "giveup", asked: asked.size };
    }

    let topIndex = 0;
    scores.forEach((s, i) => {
        if (s > scores[topIndex]) topIndex = i;
    });

    const confident = scores[topIndex] / total >= GUESS_CONFIDENCE && asked.size >= MIN_QUESTIONS_BEFORE_GUESS;
    const outOfQuestions = asked.size >= MAX_QUESTIONS;
    const question = confident || outOfQuestions ? null : pickQuestion(books, scores, questions, asked, random);

    if (question) {
        return {
            status: "question",
            question: { id: question.id, text: questionText(question) },
            asked: asked.size,
            maxQuestions: MAX_QUESTIONS,
        };
    }

    const book = books[topIndex];
    return {
        status: "guess",
        asked: asked.size,
        guess: {
            id: book.id,
            title: book.title,
            author: book.author,
            publisher: book.publisher,
            imageUrl: book.imageUrl,
            path: bookPath({ id: book.id, isbn: book.isbn }),
        },
    };
}
