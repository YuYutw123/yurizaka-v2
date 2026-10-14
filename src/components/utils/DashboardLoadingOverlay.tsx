"use client";

import { useEffect, useState } from "react";
import RunningLoader from "@/components/ui/RunningLoader";
import { useDashboardLoading } from "./DashboardLoadingProvider";

export default function DashboardLoadingOverlay() {
    const { isLoading } = useDashboardLoading();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        let timeout: ReturnType<typeof setTimeout>;
        if (isLoading) {
            setMounted(true);
        } else if (mounted) {
            timeout = setTimeout(() => setMounted(false), 250);
        }
        return () => clearTimeout(timeout);
    }, [isLoading, mounted]);

    if (!mounted) return null;

    return (
        <div
            className={`pointer-events-none absolute inset-0 z-20 flex min-h-full items-center justify-center bg-white/90 px-4 transition-opacity duration-300 ${
            isLoading ? "opacity-100" : "opacity-0"
        }`}
        >
            <div className="pointer-events-none flex w-full max-w-xs flex-col items-center gap-3 rounded-2xl px-6 py-6 text-center sm:max-w-sm">
                <RunningLoader size="md" />
            </div>
        </div>
    );
}