"use client";

import {
    ReadonlyURLSearchParams,
    usePathname,
    useSearchParams,
} from "next/navigation";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

type RouteLoadingContextValue = {
    isLoading: boolean;
    startTransition: (target?: string) => void;
    targetRoute: string | null;
};

const RouteLoadingContext = createContext<RouteLoadingContextValue | undefined>(
    undefined
);

const buildRouteKey = (
    pathname: string | null,
    searchParams: ReadonlyURLSearchParams | null
) => {
    if (!pathname) return "/";
    const search = searchParams?.toString();
    return search ? `${pathname}?${search}` : pathname;
};

export function RouteLoadingProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [isLoading, setIsLoading] = useState(false);
    const [targetRoute, setTargetRoute] = useState<string | null>(null);

    const currentRouteKey = useMemo(
        () => buildRouteKey(pathname, searchParams),
        [pathname, searchParams]
    );

    const stop = useCallback(() => {
        setIsLoading(false);
        setTargetRoute(null);
    }, []);

    useEffect(() => {
        if (!targetRoute) return;
        if (currentRouteKey === targetRoute) {
            const timeout = setTimeout(stop, 220);
            return () => clearTimeout(timeout);
        }
    }, [currentRouteKey, stop, targetRoute]);

    const startTransition = useCallback(
        (next?: string) => {
            if (!next || next === currentRouteKey) return;

            if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "auto" });
            }

            setTargetRoute(next);
            setIsLoading(true);
        },
        [currentRouteKey]
    );

    useEffect(() => {
        const clickHandler = (event: MouseEvent) => {
            if (
                event.button !== 0 ||
                event.metaKey ||
                event.ctrlKey ||
                event.shiftKey ||
                event.altKey
            ) {
                return;
            }

            const anchor =
                (event.target as HTMLElement)?.closest<HTMLAnchorElement>(
                    "a[href]"
                );
            if (!anchor) return;
            if (anchor.dataset.routeLoading === "ignore") return;
            if (anchor.target && anchor.target !== "_self") return;

            const href = anchor.getAttribute("href");
            if (!href || href.startsWith("#")) return;

            const url = new URL(href, window.location.origin);
            if (url.origin !== window.location.origin) return;

            const composed =
                url.pathname +
                (url.search ?? "") +
                (url.hash && url.hash !== "#" ? url.hash : "");

            startTransition(composed);
        };

        document.addEventListener("click", clickHandler);
        return () => document.removeEventListener("click", clickHandler);
    }, [startTransition]);

    const value = useMemo(
        () => ({
            isLoading,
            startTransition,
            targetRoute,
        }),
        [isLoading, startTransition, targetRoute]
    );

    return (
        <RouteLoadingContext.Provider value={value}>
            {children}
        </RouteLoadingContext.Provider>
    );
}

export function useRouteLoading() {
    const ctx = useContext(RouteLoadingContext);
    if (!ctx) throw new Error("useRouteLoading must be used within provider");
    return ctx;
}