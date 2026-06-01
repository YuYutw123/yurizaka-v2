import type { Metadata } from "next";
import { generateSystemPageMetadata, SystemPage } from "@/components/SystemPage";

export async function generateMetadata(): Promise<Metadata> {
    return generateSystemPageMetadata({
        slug: "privacy",
        title: "隱私政策",
        description: "百合坂網站的隱私政策，說明我們如何蒐集、使用與保護您的個人資料。",
    });
}

export default function PrivacyPage() {
    return <SystemPage slug="privacy" fallbackTitle="隱私政策" />;
}
