"use client";

import { useEffect, useState } from "react";
import { useRouteLoading } from "./RouteLoadingProvider";

type MatchTarget = { startsWith?: string[]; includes?: string[] };

export default function RouteLoadingOverlay({
    children,
    className = "",
    matchTarget,
}: {
    children: React.ReactNode;
    className?: string;
    matchTarget?: MatchTarget;
}) {
    const { isLoading, targetRoute } = useRouteLoading();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        const id = requestAnimationFrame(() => setMounted(true));
        return () => cancelAnimationFrame(id);
    }, []);

    const shouldTrack =
        !matchTarget ||
        (!!targetRoute &&
            (!matchTarget.startsWith || matchTarget.startsWith.some((prefix) => targetRoute.startsWith(prefix))) &&
            (!matchTarget.includes || matchTarget.includes.some((keyword) => targetRoute.includes(keyword))));

    const loadingState = mounted && shouldTrack && isLoading;

    return (
        <div
            className={className}
            data-route-loading={loadingState ? "true" : "false"}
            aria-busy={loadingState || undefined}
        >
            {children}
        </div>
    );
}