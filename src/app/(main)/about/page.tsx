import type { Metadata } from "next";
import { generateSystemPageMetadata, SystemPage } from "@/components/SystemPage";

export async function generateMetadata(): Promise<Metadata> {
    return generateSystemPageMetadata({
        slug: "about",
        title: "關於我們",
        description: "百合坂（Yurizaka）是致力於整理與推廣臺灣百合作品的非營利網站，成立於 2025 年。",
    });
}

export default function AboutPage() {
    return <SystemPage slug="about" fallbackTitle="關於我們" />;
}
