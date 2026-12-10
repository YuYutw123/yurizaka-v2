import { describe, expect, it } from "vitest";
import { isQuizHost, QUIZ_URL, resolveQuizRouting } from "./quizHost";
import { SITE_URL } from "./seo";

const mainHost = new URL(SITE_URL).host;

describe("isQuizHost", () => {
    it("quiz. 開頭的網域（含連接埠、大小寫）視為測驗站", () => {
        expect(isQuizHost("quiz.yurizaka.com")).toBe(true);
        expect(isQuizHost("Quiz.Yurizaka.com")).toBe(true);
        expect(isQuizHost("quiz.localhost:3000")).toBe(true);
    });

    it("其他網域與空值不是測驗站", () => {
        expect(isQuizHost("yurizaka.com")).toBe(false);
        expect(isQuizHost("myquiz.yurizaka.com")).toBe(false);
        expect(isQuizHost(null)).toBe(false);
    });
});

describe("resolveQuizRouting：測驗站網域", () => {
    const route = (pathname: string, search = "") => resolveQuizRouting({ host: "quiz.yurizaka.com", pathname, search, isProduction: true });

    it("根路徑改寫到 /quiz", () => {
        expect(route("/")).toEqual({ action: "rewrite", pathname: "/quiz" });
    });

    it("測驗頁、測驗 API 與分享圖直接放行", () => {
        expect(route("/quiz")).toEqual({ action: "next" });
        expect(route("/api/quiz/next")).toEqual({ action: "next" });
        expect(route("/opengraph-image")).toEqual({ action: "next" });
    });

    it("其他路徑導回主站並保留查詢字串", () => {
        expect(route("/books/9786263554238", "?a=1")).toEqual({ action: "redirect", url: `${SITE_URL}/books/9786263554238?a=1` });
        expect(route("/quizzes")).toEqual({ action: "redirect", url: `${SITE_URL}/quizzes` });
    });
});

describe("resolveQuizRouting：主站網域", () => {
    it("正式環境的 /quiz 永久轉址到測驗站", () => {
        expect(resolveQuizRouting({ host: mainHost, pathname: "/quiz", isProduction: true })).toEqual({ action: "redirect", url: `${QUIZ_URL}/` });
        expect(resolveQuizRouting({ host: mainHost, pathname: "/quiz/x", search: "?a=1", isProduction: true })).toEqual({
            action: "redirect",
            url: `${QUIZ_URL}/x?a=1`,
        });
    });

    it("非正式環境或其他網域（本機、預覽部署）不轉址，可以直接開 /quiz", () => {
        expect(resolveQuizRouting({ host: mainHost, pathname: "/quiz", isProduction: false })).toEqual({ action: "next" });
        expect(resolveQuizRouting({ host: "preview-abc.vercel.app", pathname: "/quiz", isProduction: true })).toEqual({ action: "next" });
    });

    it("主站其他頁面不受影響", () => {
        expect(resolveQuizRouting({ host: mainHost, pathname: "/worklist", isProduction: true })).toEqual({ action: "next" });
        expect(resolveQuizRouting({ host: mainHost, pathname: "/quizzes", isProduction: true })).toEqual({ action: "next" });
    });
});
