"use client";

import { useEffect, useState } from "react";

interface TableLoadingOverlayProps {
    visible: boolean;
}

const stages = ["跑...", "跑跑...", "跑跑跑..."];

export default function TableLoadingOverlay({ visible }: TableLoadingOverlayProps) {
    const [mounted, setMounted] = useState(false);
    const [stageIndex, setStageIndex] = useState(0);

    useEffect(() => {
        let timeout: ReturnType<typeof setTimeout>;
        if (visible) {
            setMounted(true);
        } else if (mounted) {
            timeout = setTimeout(() => setMounted(false), 250);
        }
        return () => clearTimeout(timeout);
    }, [visible, mounted]);

    useEffect(() => {
        if (!visible) {
            setStageIndex(0);
            return;
        }

        const id = setInterval(() => {
            setStageIndex((prev) => (prev + 1) % stages.length);
        }, 400);

        return () => clearInterval(id);
    }, [visible]);

    if (!mounted) return null;

    return (
        <div
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/80 backdrop-blur-[0.5px] transition-opacity duration-200 ${
                visible ? "opacity-100" : "opacity-0"
            }`}
        >
            <div className="flex flex-col items-center gap-2 px-4 py-4 text-center">
                <span className="h-8 w-8 animate-spin rounded-full border-4 border-pink-200 border-t-pink-500" />
                <p className="text-xs font-semibold text-pink-600">
                    {stages[stageIndex]}
                </p>
            </div>
        </div>
    );
}
