"use client";

import { ReactNode } from "react";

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
                <div className="h-10 w-10 animate-spin rounded-full border-4 border-neutral-200 border-t-blue-500" />
            </div>
        </div>
    );
}
