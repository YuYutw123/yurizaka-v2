import type { Metadata } from "next";
import { generateSystemPageMetadata, SystemPage } from "@/components/layout/SystemPage";
import { systemPage } from "@/lib/strings";

export async function generateMetadata(): Promise<Metadata> {
    return generateSystemPageMetadata({
        slug: "privacy",
        title: systemPage.privacyTitle,
        description: systemPage.privacyDesc,
    });
}

export default function PrivacyPage() {
    return <SystemPage slug="privacy" fallbackTitle={systemPage.privacyTitle} />;
}
