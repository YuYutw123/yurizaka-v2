import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { getSiteViewTotal, recordSiteView } from "@/lib/repositories/siteViewRepository";
import { VISIT_COOKIE, VISIT_WINDOW_SECONDS, isBotUserAgent } from "@/lib/siteStats";
import { apiErrors as apiStr } from "@/lib/strings";

// POST /api/site-views — 回報一次造訪並取得網站瀏覽人次。
// 同一個瀏覽器 24 小時內只計算一次（以 cookie 判斷），自動化程式不計算。
export async function POST() {
    try {
        const cookieStore = await cookies();
        const userAgent = (await headers()).get("user-agent");
        const counted = !cookieStore.has(VISIT_COOKIE) && !isBotUserAgent(userAgent);

        if (counted) {
            try {
                await recordSiteView();
            } catch (err) {
                // 記錄失敗不影響顯示，也不設定 cookie，下次造訪會再試一次
                console.error("Failed to record site view:", err instanceof Error ? err.message : err);
                return NextResponse.json({ total: await getSiteViewTotal() });
            }
        }

        const response = NextResponse.json({ total: await getSiteViewTotal() });
        if (counted) {
            response.cookies.set(VISIT_COOKIE, "1", {
                maxAge: VISIT_WINDOW_SECONDS,
                path: "/",
                httpOnly: true,
                sameSite: "lax",
                secure: process.env.NODE_ENV === "production",
            });
        }
        return response;
    } catch (err) {
        console.error(err instanceof Error ? err.message : String(err));
        return NextResponse.json({ message: apiStr.internal }, { status: 500 });
    }
}
