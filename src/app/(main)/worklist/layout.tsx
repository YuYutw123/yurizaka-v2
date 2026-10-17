import type { Metadata } from "next";
import { buildMetadata } from "@/lib/seo";

import { worklist as wlStr } from "@/lib/strings";

export const metadata: Metadata = buildMetadata({
    title: wlStr.metaTitle,
    description: wlStr.metaDesc,
    path: "/worklist",
});

export default function WorklistLayout({ children }: { children: React.ReactNode }) {
    return <>{children}</>;
}
