import { QUIZ_ANSWERS, type QuizAnswer, type QuizRequest } from "./types";

/** 一場遊戲的回答數不會超過題數上限，超過的請求直接拒絕，避免被拿來送超大 payload */
const MAX_ITEMS = 100;
const MAX_ID_LENGTH = 200;

/** 驗證請求內容；格式不符回傳 null */
export function parseQuizRequest(body: unknown): QuizRequest | null {
    if (typeof body !== "object" || body === null) return null;
    const { answers, rejectedBookIds } = body as Record<string, unknown>;
    if (!Array.isArray(answers) || !Array.isArray(rejectedBookIds)) return null;
    if (answers.length > MAX_ITEMS || rejectedBookIds.length > MAX_ITEMS) return null;

    const parsedAnswers: QuizRequest["answers"] = [];
    for (const item of answers) {
        if (typeof item !== "object" || item === null) return null;
        const { questionId, answer } = item as Record<string, unknown>;
        if (typeof questionId !== "string" || questionId.length === 0 || questionId.length > MAX_ID_LENGTH) return null;
        if (typeof answer !== "string" || !QUIZ_ANSWERS.includes(answer as QuizAnswer)) return null;
        parsedAnswers.push({ questionId, answer: answer as QuizAnswer });
    }

    if (!rejectedBookIds.every((id) => typeof id === "string" && id.length > 0 && id.length <= MAX_ID_LENGTH)) return null;

    return { answers: parsedAnswers, rejectedBookIds: rejectedBookIds as string[] };
}
