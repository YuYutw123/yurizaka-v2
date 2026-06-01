import type { Metadata } from "next";
import "@/styles/globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { RouteLoadingProvider } from "@/components/utils/RouteLoadingProvider";

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://yurizaka.com"),
    title: "百合坂 - 臺灣百合作品資訊整合平台",
    description: "百合坂（Yurizaka） 是致力於整理與推廣臺灣百合作品的非營利網站，成立於 2025 年。最初以 Google Sheet 形式對外公開資料，後逐步建置成目前的網站，期望能提供臺灣出版之正版百合作品更清晰且統一的資訊資源。",
    icons: {
        icon: "https://yurizaka.com/favicon.png",
    },
    openGraph: {
        siteName: "百合坂",
        locale: "zh_TW",
        type: "website",
    },
    twitter: {
        card: "summary",
        site: "@yurizaka",
    },
};

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <RouteLoadingProvider>
            <div className="overflow-clip font-notoTC flex flex-col min-h-screen">
                <Navbar />
                {children}
                <Footer />
            </div>
        </RouteLoadingProvider>
    );
}
