"use client";

import { useRef, useEffect } from "react";
import { worklist as wlStr } from "@/lib/strings";

type TypeTabsProps = {
    types: { type: string; count: number }[];
    selected: string | null;
    onSelectType: (type: string, index: number) => void;
    onKeyDown: (event: React.KeyboardEvent, index: number) => void;
    tabButtonsRef: React.RefObject<Array<HTMLButtonElement | null>>;
};

export default function TypeTabs({ types, selected, onSelectType, onKeyDown, tabButtonsRef }: TypeTabsProps) {
    const tabsRef = useRef<HTMLDivElement | null>(null);
    const hasScrolledRef = useRef(false);

    useEffect(() => {
        if (hasScrolledRef.current) return;
        if (!selected || types.length === 0 || !tabsRef.current) return;

        const index = types.findIndex((t) => t.type === selected);
        if (index === -1) return;

        const container = tabsRef.current;
        const btn = tabButtonsRef.current[index];
        if (!btn) return;

        const handle = requestAnimationFrame(() => {
            const containerRect = container.getBoundingClientRect();
            const btnRect = btn.getBoundingClientRect();

            // Only proceed if elements are actually laid out (non-zero width)
            if (btnRect.width === 0 || containerRect.width === 0) return;

            // Check if the tab button is fully within the visible area of the scroll container
            const isVisible = btnRect.left >= containerRect.left && btnRect.right <= containerRect.right;
            if (!isVisible) {
                btn.scrollIntoView({ behavior: "auto", inline: "center", block: "nearest" });
            }
            hasScrolledRef.current = true;
        });

        return () => cancelAnimationFrame(handle);
    }, [selected, types, tabButtonsRef]);

    function scrollButtonIntoView(index: number) {
        const btn = tabButtonsRef.current[index];
        btn?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        btn?.focus();
    }

    return (
        <div className="scrollbar-frame">
            <div
                role="tablist"
                aria-label={wlStr.scrollTabsLabel}
                aria-describedby="scrollTabsHint"
                id="scrollTabs"
                ref={tabsRef}
                className="grid grid-flow-col auto-cols-[minmax(140px,180px)] sm:auto-cols-[minmax(180px,220px)] gap-3 overflow-x-auto px-1 py-4 snap-x snap-proximity"
                style={{ WebkitOverflowScrolling: "touch" }}
            >
                {types.map(({ type, count }, index) => (
                    <button
                        key={type}
                        role="tab"
                        id={`tab-${index}`}
                        aria-selected={selected === type}
                        aria-controls="scrollPanel"
                        tabIndex={selected === type ? 0 : -1}
                        data-type={type}
                        ref={(el) => {
                            tabButtonsRef.current[index] = el;
                        }}
                        onClick={() => {
                            onSelectType(type, index);
                            scrollButtonIntoView(index);
                        }}
                        onKeyDown={(event) => onKeyDown(event, index)}
                        className={`snap-start min-h-[64px] rounded-2xl border px-4 py-3 text-left cursor-pointer transition duration-200 focus:outline-none focus:ring-2 focus:ring-pink-200 ${selected === type ? "border-pink-400 bg-pink-50" : "border-[#f3d5e4] bg-white hover:bg-pink-50/20 hover:border-pink-200"} shadow-sm`}
                    >
                        <span className={`block text-sm font-bold leading-[1.25] ${selected === type ? "text-pink-600" : "text-[#2d1c26]"}`}>{type}</span>
                        <span className={`block mt-1 text-xs ${selected === type ? "text-pink-500/80" : "text-[#6b5462]"}`}>{wlStr.bookCount(count)}</span>
                    </button>
                ))}
            </div>
 
            <div id="scrollTabsHint" className="mt-2 flex items-center justify-center gap-2 text-xs text-[#6b5462]">
                <span className="inline-flex h-5 items-center rounded-full border border-[#f3d5e4] bg-pink-50/50 px-2.5 font-semibold text-pink-600 shadow-sm">
                    {wlStr.scrollHint}
                </span>
                <span>{wlStr.scrollHintMore}</span>
                <span aria-hidden="true" className="tracking-widest text-[#c9a8b8]">
                    ← →
                </span>
            </div>
        </div>
    );
}