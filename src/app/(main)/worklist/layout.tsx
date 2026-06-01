import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "作品列表 — 百合坂",
    description: "瀏覽百合坂收錄的臺灣百合漫畫、輕小說等作品，支援依類型篩選、搜尋書名或作者，以及排序功能。",
    openGraph: {
        title: "作品列表 — 百合坂",
        description: "瀏覽百合坂收錄的臺灣百合漫畫、輕小說等作品，支援依類型篩選、搜尋書名或作者，以及排序功能。",
        type: "website",
    },
    alternates: {
        canonical: "/worklist",
    },
};

export default function WorklistLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
