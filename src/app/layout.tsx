import { RouteLoadingProvider } from "@/components/utils/RouteLoadingProvider";
import { MantineWrapper } from "@/components/providers/MantineWrapper";
import { ensureAdminExists } from "@/lib/auth";
import type { Metadata } from "next";
import { site } from "@/lib/strings";

ensureAdminExists();

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://yurizaka.com"),
    title: {
        default: site.title,
        template: `%s | ${site.name}`,
    },
    description: site.description,
    keywords: ["百合", "Yuri", "百合作品", "GL", "Girls Love", "百合小說", "百合漫畫"],
    authors: [{ name: "Yurizaka" }],
    icons: {
        icon: "https://yurizaka.com/favicon.png",
    },
    openGraph: {
        siteName: site.name,
        locale: "zh_TW",
        type: "website",
        title: {
            default: site.title,
            template: `%s | ${site.name}`,
        },
        description: site.description,
        url: "https://yurizaka.com",
    },
    twitter: {
        card: "summary_large_image",
        site: "@yurizaka",
        title: {
            default: site.title,
            template: `%s | ${site.name}`,
        },
        description: site.description,
    },
    alternates: {
        canonical: "https://yurizaka.com",
    },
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
        <html lang="en">
            <body>
                <MantineWrapper>
                    <RouteLoadingProvider>{children}</RouteLoadingProvider>
                </MantineWrapper>
            </body>
        </html>
    );
}
