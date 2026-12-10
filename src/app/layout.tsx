import { RouteLoadingProvider } from "@/components/utils/RouteLoadingProvider";
import { MantineWrapper } from "@/components/providers/MantineWrapper";
import { Suspense } from "react";
import { mantineHtmlProps } from "@mantine/core";
import { ensureAdminExists } from "@/lib/auth";
import type { Metadata, Viewport } from "next";
import { DEFAULT_OG_IMAGE, SITE_URL, siteJsonLd } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import GoogleAnalytics from "@/components/analytics/GoogleAnalytics";
import { site } from "@/lib/strings";
import { Analytics } from "@vercel/analytics/next";
import { Noto_Sans_TC } from "next/font/google";

/**
 * 主要字型：建置時下載並由本站提供，不再於 CSS 內 @import Google Fonts（會擋住首次繪製）。
 * 中文字型被切成上百個分段檔，瀏覽器只下載畫面上用到的字，所以不預先載入（preload: false）。
 */
const notoSansTC = Noto_Sans_TC({
    weight: ["400", "700"],
    display: "swap",
    preload: false,
    variable: "--font-noto-tc-loaded",
});

ensureAdminExists();

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: site.title,
        template: `%s | ${site.name}`,
    },
    description: site.description,
    applicationName: site.name,
    keywords: ["百合", "Yuri", "百合作品", "GL", "Girls Love", "百合小說", "百合漫畫", "臺灣百合", "台灣角川", "輕小說"],
    authors: [{ name: site.name, url: SITE_URL }],
    creator: site.name,
    publisher: site.name,
    formatDetection: { telephone: false, email: false, address: false },
    icons: {
        icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/favicon.png", type: "image/png", sizes: "192x192" }],
        apple: "/favicon.png",
    },
    // canonical 由各頁面自行設定（buildMetadata），根層不可設定，否則所有頁面都會指向首頁
    openGraph: {
        siteName: site.name,
        locale: "zh_TW",
        type: "website",
        title: site.title,
        description: site.description,
        url: "/",
        images: [DEFAULT_OG_IMAGE],
    },
    twitter: {
        card: "summary_large_image",
        title: site.title,
        description: site.description,
        images: [DEFAULT_OG_IMAGE.url],
    },
};

export const viewport: Viewport = {
    themeColor: "#f472b6",
    colorScheme: "light",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        // mantineHtmlProps：伺服器端就輸出 data-mantine-color-scheme="light"，載入時不會先套到深色
        <html lang="zh-Hant-TW" className={notoSansTC.variable} {...mantineHtmlProps}>
            <body>
                <JsonLd data={siteJsonLd()} />
                {/* GoogleAnalytics 使用 useSearchParams，需要 Suspense 邊界 */}
                <Suspense fallback={null}>
                    <GoogleAnalytics />
                </Suspense>
                <MantineWrapper>
                    <RouteLoadingProvider>{children}</RouteLoadingProvider>
                </MantineWrapper>
                <Analytics />
            </body>
        </html>
    );
}
