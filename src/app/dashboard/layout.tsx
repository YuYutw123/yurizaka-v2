import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireAuth } from "@/server/requireAuth";
import DashboardShell from "@/components/dashboard/DashboardShell";
import type { Metadata } from "next";
import { NO_INDEX } from "@/lib/seo";
import { seo as seoStr } from "@/lib/strings";
import "@/styles/globals.css";

export const metadata: Metadata = {
    title: seoStr.dashboardTitle,
    robots: NO_INDEX,
};

export default async function DashboardLayout({ children }: { children: ReactNode }) {
    let user;
    try {
        user = await requireAuth();
    } catch {
        redirect("/login");
    }

    // viewer 完全無法進入 Dashboard
    if (user.role === "viewer" || user.is_suspended) {
        redirect("/settings");
    }

    return <DashboardShell>{children}</DashboardShell>;
}