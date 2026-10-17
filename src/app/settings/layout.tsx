import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireAuth } from "@/server/requireAuth";
import DashboardShell from "@/components/dashboard/DashboardShell";
import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo";
import { seo as seoStr } from "@/lib/strings";
import "@/styles/globals.css";

export const metadata: Metadata = {
    title: seoStr.settingsTitle,
    robots: NO_INDEX,
};

export default async function DashboardLayout({ children }: { children: ReactNode }) {
    try {
        await requireAuth();
    } catch {
        redirect("/login");
    }

    return <DashboardShell>{children}</DashboardShell>;
}