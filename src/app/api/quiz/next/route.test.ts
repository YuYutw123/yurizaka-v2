import { beforeEach, describe, expect, it, vi } from "vitest";

const listQuizBooks = vi.hoisted(() => vi.fn());
vi.mock("@/lib/repositories/quizRepository", () => ({ listQuizBooks }));

import { POST } from "./route";
import { makeBook } from "@/lib/quiz/fixtures";

function post(body: unknown, raw?: string) {
    return POST(new Request("http://localhost/api/quiz/next", { method: "POST", body: raw ?? JSON.stringify(body) }));
}

describe("POST /api/quiz/next", () => {
    beforeEach(() => {
        listQuizBooks.mockReset();
        vi.spyOn(console, "error").mockImplementation(() => {});
    });

    it("回傳下一題", async () => {
        listQuizBooks.mockResolvedValue([makeBook({ id: "a", publisher: "青文" }), makeBook({ id: "b", publisher: "尖端" })]);
        const res = await post({ answers: [], rejectedBookIds: [] });
        expect(res.status).toBe(200);
        expect((await res.json()).status).toBe("question");
    });

    it("JSON 無效或格式不符回 400，且不查資料庫", async () => {
        expect((await post(null, "{not json")).status).toBe(400);
        expect((await post({ answers: "x" })).status).toBe(400);
        expect(listQuizBooks).not.toHaveBeenCalled();
    });

    it("資料庫失敗回 500", async () => {
        listQuizBooks.mockRejectedValue(new Error("db down"));
        expect((await post({ answers: [], rejectedBookIds: [] })).status).toBe(500);
    });
});
