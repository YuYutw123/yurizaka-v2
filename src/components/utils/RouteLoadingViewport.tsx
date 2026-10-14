"use client";

import { ReactNode } from "react";
import RunningLoader from "@/components/ui/RunningLoader";

export default function RouteLoadingViewport({
    children,
    forceLoading = false,
}: {
    children: ReactNode;
    forceLoading?: boolean;
}) {
    const loading = forceLoading;

    return (
        <div className="relative min-h-48">
            <div
                className={` ${
                    loading
                        ? "invisible pointer-events-none"
                        : "visible"
                }`}
                aria-hidden={loading}
            >
                {children}
            </div>

            <div
                className={`pointer-events-none absolute inset-0 flex mt-12 items-start justify-center ${
                    loading
                        ? "visible"
                        : "invisible"
                }`}
                aria-hidden={!loading}
            >
                {loading && <RunningLoader size="md" />}
            </div>
        </div>
    );
}
