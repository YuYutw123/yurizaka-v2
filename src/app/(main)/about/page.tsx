import type { Metadata } from "next";
import { SystemPage, generateSystemPageMetadata } from "@/components/layout/SystemPage";
import { systemPage } from "@/lib/strings";

export async function generateMetadata(): Promise<Metadata> {
    return generateSystemPageMetadata({
        slug: "about",
        title: systemPage.aboutTitle,
        description: systemPage.aboutDesc,
    });
}

export default function AboutPage() {
    return <SystemPage slug="about" fallbackTitle={systemPage.aboutTitle} />;
}
