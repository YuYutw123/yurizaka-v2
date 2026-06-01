"use client";

import { useEffect, useRef, useState } from "react";
import { useRouteLoading } from "./RouteLoadingProvider";

export default function RouteProgressBar({
    trackClassName = "bg-pink-100/60",
    barClassName = "bg-pink-400",
    heightClassName = "h-0.5",
}: {
    trackClassName?: string;
    barClassName?: string;
    heightClassName?: string;
}) {
    const { isLoading } = useRouteLoading();
    const [mounted, setMounted] = useState(false);
    const [progress, setProgress] = useState(0);
    const intervalRef = useRef<number | null>(null);
    const resetRef = useRef<number | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        return () => {
            if (intervalRef.current != null) {
                window.clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
            if (resetRef.current != null) {
                window.clearTimeout(resetRef.current);
                resetRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (intervalRef.current != null) {
            window.clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        if (resetRef.current != null) {
            window.clearTimeout(resetRef.current);
            resetRef.current = null;
        }

        if (isLoading) {
            setProgress((prev) => (prev > 0 ? prev : 12));

            intervalRef.current = window.setInterval(() => {
                setProgress((prev) => {
                    if (prev >= 90) return prev;
                    const delta = prev < 30 ? 10 : prev < 60 ? 6 : 2;
                    return Math.min(90, prev + delta);
                });
            }, 180);
            return;
        }

        setProgress((prev) => (prev > 0 ? 100 : 0));
        resetRef.current = window.setTimeout(() => setProgress(0), 320);
    }, [isLoading]);

    const visible = progress > 0;

    if (!mounted) return null;

    return (
        <div
            className={`pointer-events-none absolute bottom-0 left-0 right-0 overflow-hidden ${heightClassName} transition-opacity duration-200 ${
                visible ? "opacity-100" : "opacity-0"
            } ${trackClassName}`}
            aria-hidden={!visible}
        >
            <div
                className={`${heightClassName} ${barClassName} transition-[width] duration-200 ease-out`}
                style={{ width: `${progress}%` }}
            />
        </div>
    );
}
