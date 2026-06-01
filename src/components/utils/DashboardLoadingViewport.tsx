"use client";

import { ReactNode } from "react";
import DashboardLoadingOverlay from "./DashboardLoadingOverlay";
import { useDashboardLoading } from "./DashboardLoadingProvider";

export default function DashboardLoadingViewport({
    children,
}: {
    children: ReactNode;
}) {
    const { isLoading } = useDashboardLoading();

    return (
        <div className="relative min-h-screen">
            <div
                className={`transition-opacity duration-200 ${
                    isLoading
                        ? "opacity-0 invisible pointer-events-none"
                        : "opacity-100 visible"
                }`}
                aria-hidden={isLoading}
            >
                {children}
            </div>
            <DashboardLoadingOverlay />
        </div>
    );
}