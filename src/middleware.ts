import { NextResponse, type NextRequest } from "next/server";
import { resolveQuizRouting } from "@/lib/quizHost";

/** 目前只處理測驗站子網域；規則見 lib/quizHost.ts（AGENTS.md §21） */
export function middleware(request: NextRequest) {
    const { pathname, search } = request.nextUrl;
    const routing = resolveQuizRouting({
        host: request.headers.get("host"),
        pathname,
        search,
        isProduction: process.env.NODE_ENV === "production",
    });

    if (routing.action === "rewrite") {
        const url = request.nextUrl.clone();
        url.pathname = routing.pathname;
        return NextResponse.rewrite(url);
    }
    if (routing.action === "redirect") {
        return NextResponse.redirect(routing.url, 308);
    }
    return NextResponse.next();
}

export const config = {
    // 排除 Next.js 內部資源與帶副檔名的靜態檔（圖片、字型、robots.txt 等）
    matcher: ["/((?!_next/|.*\\..*).*)"],
};
