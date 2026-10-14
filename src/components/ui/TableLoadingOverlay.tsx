"use client";

import { useEffect, useState } from "react";
import RunningLoader from "@/components/ui/RunningLoader";

interface TableLoadingOverlayProps {
    visible: boolean;
}

export default function TableLoadingOverlay({ visible }: TableLoadingOverlayProps) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        let timeout: ReturnType<typeof setTimeout>;
        if (visible) {
            setMounted(true);
        } else if (mounted) {
            timeout = setTimeout(() => setMounted(false), 250);
        }
        return () => clearTimeout(timeout);
    }, [visible, mounted]);

    if (!mounted) return null;

    return (
        <div
            className={`pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-white/80 backdrop-blur-[0.5px] transition-opacity duration-200 ${
                visible ? "opacity-100" : "opacity-0"
            }`}
        >
            <RunningLoader size="sm" className="px-4 py-4" />
        </div>
    );
}
