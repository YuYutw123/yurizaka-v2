import { describe, expect, it } from "vitest";
import { parseQuizRequest } from "./request";

describe("parseQuizRequest", () => {
    it("接受合法的請求", () => {
        expect(parseQuizRequest({ answers: [{ questionId: "publisher:青文", answer: "yes" }], rejectedBookIds: ["b1"] })).toEqual({
            answers: [{ questionId: "publisher:青文", answer: "yes" }],
            rejectedBookIds: ["b1"],
        });
        expect(parseQuizRequest({ answers: [], rejectedBookIds: [] })).toEqual({ answers: [], rejectedBookIds: [] });
    });

    it.each([
        ["非物件", null],
        ["缺少欄位", { answers: [] }],
        ["回答不是陣列", { answers: "x", rejectedBookIds: [] }],
        ["不合法的回答值", { answers: [{ questionId: "a", answer: "maybe" }], rejectedBookIds: [] }],
        ["空的 questionId", { answers: [{ questionId: "", answer: "yes" }], rejectedBookIds: [] }],
        ["questionId 過長", { answers: [{ questionId: "x".repeat(201), answer: "yes" }], rejectedBookIds: [] }],
        ["rejectedBookIds 含非字串", { answers: [], rejectedBookIds: [1] }],
        ["回答數量過多", { answers: Array.from({ length: 101 }, () => ({ questionId: "a", answer: "yes" })), rejectedBookIds: [] }],
    ])("拒絕：%s", (_label, body) => {
        expect(parseQuizRequest(body)).toBeNull();
    });
});
