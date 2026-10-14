"use client";

import { useEffect, useState } from "react";
import { common as commonStr } from "@/lib/strings";

type RunningLoaderProps = {
    /** sm：表格 / 區塊內；md：整頁或大區塊 */
    size?: "sm" | "md";
    className?: string;
};

const SIZES = {
    sm: { spinner: "h-8 w-8 border-4", text: "text-xs" },
    md: { spinner: "h-10 w-10 border-4 sm:h-12 sm:w-12", text: "text-sm sm:text-base" },
};

/** 全站統一的載入動畫：粉色轉圈 ＋「跑... → 跑跑... → 跑跑跑...」 */
export default function RunningLoader({ size = "md", className = "" }: RunningLoaderProps) {
    const stages = commonStr.runningStages;
    const [stageIndex, setStageIndex] = useState(0);

    useEffect(() => {
        const id = setInterval(() => setStageIndex((prev) => (prev + 1) % stages.length), 400);
        return () => clearInterval(id);
    }, [stages.length]);

    const s = SIZES[size];
    return (
        <div role="status" aria-live="polite" className={`flex flex-col items-center gap-2 text-center ${className}`}>
            <span className={`animate-spin rounded-full border-pink-200 border-t-pink-500 ${s.spinner}`} />
            <p className={`font-semibold text-pink-600 ${s.text}`}>{stages[stageIndex]}</p>
        </div>
    );
}
