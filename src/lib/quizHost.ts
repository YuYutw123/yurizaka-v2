import { SITE_URL } from "@/lib/seo";

/** 測驗站網址（不含結尾斜線） */
export const QUIZ_URL = (process.env.NEXT_PUBLIC_QUIZ_URL || "https://quiz.yurizaka.com").replace(/\/+$/, "");

/** 測驗站頁面在程式內的實際路由（app/quiz） */
export const QUIZ_ROUTE = "/quiz";

/** 在測驗站網域上可以直接存取的路徑前綴，其他路徑一律導回主站 */
const QUIZ_HOST_ALLOWED_PREFIXES = [QUIZ_ROUTE, "/api/quiz", "/opengraph-image"];

export type QuizRouting =
    | { action: "next" }
    | { action: "rewrite"; pathname: string }
    | { action: "redirect"; url: string };

/** 子網域以 `quiz.` 開頭（含本機測試用的 quiz.localhost） */
export function isQuizHost(host: string | null | undefined): boolean {
    return !!host && host.split(":")[0].toLowerCase().startsWith("quiz.");
}

function matchesPrefix(pathname: string, prefix: string): boolean {
    return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * 子網域路由規則（純函式，由 middleware 套用）：
 * - 測驗站網域：`/` 改寫到 `/quiz`；測驗站與其 API 以外的路徑導回主站。
 * - 主站正式網域：`/quiz` 永久轉址到測驗站網域，避免同一頁出現兩個網址。
 *   本機與預覽部署的網域不是正式網域，所以不轉址，可以直接開 `/quiz` 測試。
 */
export function resolveQuizRouting(input: {
    host: string | null | undefined;
    pathname: string;
    search?: string;
    isProduction: boolean;
}): QuizRouting {
    const { host, pathname, search = "", isProduction } = input;

    if (isQuizHost(host)) {
        if (pathname === "/") return { action: "rewrite", pathname: QUIZ_ROUTE };
        if (QUIZ_HOST_ALLOWED_PREFIXES.some((prefix) => matchesPrefix(pathname, prefix))) return { action: "next" };
        return { action: "redirect", url: `${SITE_URL}${pathname}${search}` };
    }

    const mainHost = new URL(SITE_URL).host;
    if (isProduction && host?.toLowerCase() === mainHost && matchesPrefix(pathname, QUIZ_ROUTE)) {
        const rest = pathname.slice(QUIZ_ROUTE.length);
        return { action: "redirect", url: `${QUIZ_URL}${rest || "/"}${search}` };
    }

    return { action: "next" };
}
