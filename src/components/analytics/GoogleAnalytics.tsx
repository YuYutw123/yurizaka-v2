"use client";

import { useEffect } from "react";
import Script from "next/script";
import { usePathname, useSearchParams } from "next/navigation";
import { initGtag, pickCampaignQuery, resolveMeasurementId, sanitizeSearchTermForAnalytics, shouldTrackPath, trackPageView, trackSearch } from "@/lib/analytics";

// NEXT_PUBLIC_ 變數必須以完整名稱參照，Next.js 才會在建置時內嵌
const DEFAULT_MEASUREMENT_ID = resolveMeasurementId(process.env.NEXT_PUBLIC_GTAG_ID, process.env.NODE_ENV);

type GoogleAnalyticsProps = {
    /** 測量 ID；未提供時使用環境變數（測試用） */
    measurementId?: string | null;
};

/**
 * Google Analytics 4。沒有設定測量 ID 或不是正式環境時什麼都不載入。
 *   - 換頁時送出 page_view：網址只含路徑與廣告活動參數（utm_*、gclid），不含搜尋字詞與其他查詢參數。
 *   - 站內搜尋（網址的 ?q=）另外送出 view_search_results，搜尋字詞經過清理，疑似個資的字詞不送。
 *   - 後台、個人設定、登入與 API 路徑一律不送。
 * 使用 useSearchParams，所以必須包在 <Suspense> 裡（見 app/layout.tsx）。
 */
export default function GoogleAnalytics({ measurementId = DEFAULT_MEASUREMENT_ID }: GoogleAnalyticsProps) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const campaignQuery = pickCampaignQuery(searchParams);
    const searchTerm = sanitizeSearchTermForAnalytics(searchParams.get("q"));
    const tracked = shouldTrackPath(pathname);

    // 換頁（或廣告活動參數改變）時送出一次瀏覽
    useEffect(() => {
        if (!measurementId || !tracked) return;
        initGtag(measurementId);
        trackPageView(pathname, campaignQuery);
    }, [measurementId, tracked, pathname, campaignQuery]);

    // 搜尋字詞改變時送出一次搜尋（排在瀏覽之後）
    useEffect(() => {
        if (!measurementId || !tracked || !searchTerm) return;
        initGtag(measurementId);
        trackSearch(pathname, searchTerm);
    }, [measurementId, tracked, pathname, searchTerm]);

    if (!measurementId) return null;
    return <Script src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`} strategy="afterInteractive" />;
}
