import type { Metadata } from "next";
import { generateSystemPageMetadata, SystemPage } from "@/components/layout/SystemPage";
import { systemPage } from "@/lib/strings";

export async function generateMetadata(): Promise<Metadata> {
    return generateSystemPageMetadata({
        slug: "terms",
        title: systemPage.termsTitle,
        description: systemPage.termsDesc,
    });
}

export default function TermsPage() {
    return <SystemPage slug="terms" fallbackTitle={systemPage.termsTitle} />;
}
