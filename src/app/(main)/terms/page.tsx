import type { Metadata } from "next";
import { generateSystemPageMetadata, SystemPage } from "@/components/SystemPage";

export async function generateMetadata(): Promise<Metadata> {
    return generateSystemPageMetadata({
        slug: "terms",
        title: "免責聲明",
        description: "百合坂網站免責聲明，說明本站提供資訊的性質與使用限制。",
    });
}

export default function TermsPage() {
    return <SystemPage slug="terms" fallbackTitle="免責聲明" />;
}
