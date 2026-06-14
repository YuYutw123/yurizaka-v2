import type { Metadata } from "next";

import { worklist as wlStr } from "@/lib/strings";

export const metadata: Metadata = {
    title: wlStr.metaTitle,
    description: wlStr.metaDesc,
    openGraph: {
        title: wlStr.metaTitle,
        description: wlStr.metaDesc,
        type: "website",
    },
    alternates: {
        canonical: "/worklist",
    },
};

export default function WorklistLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
