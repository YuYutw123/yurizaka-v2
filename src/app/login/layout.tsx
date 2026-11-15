import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo";
import { seo as seoStr } from "@/lib/strings";

export const metadata: Metadata = {
    title: seoStr.loginTitle,
    robots: NO_INDEX,
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
    return children;
}
