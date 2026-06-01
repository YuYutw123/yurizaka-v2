"use client";

import { useEffect, useState } from "react";
import { useDashboardLoading } from "./DashboardLoadingProvider";

const stages = ["跑...", "跑跑...", "跑跑跑..."];

export default function DashboardLoadingOverlay() {
    const { isLoading } = useDashboardLoading();
    const [mounted, setMounted] = useState(false);
    const [stageIndex, setStageIndex] = useState(0);

    useEffect(() => {
        let timeout: ReturnType<typeof setTimeout>;
        if (isLoading) {
            setMounted(true);
        } else if (mounted) {
            timeout = setTimeout(() => setMounted(false), 250);
        }
        return () => clearTimeout(timeout);
    }, [isLoading, mounted]);

    useEffect(() => {
        if (!isLoading) {
            setStageIndex(0);
            return;
        }

        const id = setInterval(() => {
            setStageIndex((prev) => (prev + 1) % stages.length);
        }, 400);

        return () => clearInterval(id);
    }, [isLoading]);

    if (!mounted) return null;

    return (
        <div
            className={`pointer-events-none absolute inset-0 z-20 flex min-h-full items-center justify-center bg-white/90 px-4 transition-opacity duration-300 ${
            isLoading ? "opacity-100" : "opacity-0"
        }`}
        >
            <div className="pointer-events-none flex w-full max-w-xs flex-col items-center gap-3 rounded-2xl px-6 py-6 text-center sm:max-w-sm">
                <span className="h-10 w-10 animate-spin rounded-full border-4 border-pink-200 border-t-pink-500 sm:h-12 sm:w-12" />
                <p className="text-sm font-semibold text-pink-700 sm:text-base">
                    {stages[stageIndex]}
                </p>
            </div>
        </div>
    );
}