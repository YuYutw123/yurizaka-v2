import { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireAuth } from "@/server/requireAuth";
import DashboardShell from "@/components/dashboard/DashboardShell";
import type { Metadata } from "next";
import "@/styles/globals.css";

export const metadata: Metadata = {
    title: "Dashboard - 百合坂",
    icons: {
        icon: "/favicon.ico",
    },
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