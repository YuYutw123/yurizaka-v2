"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faList,
    faChevronUp,
    faChevronDown,
} from "@fortawesome/free-solid-svg-icons";
import Link from "next/link";
import clsx from "clsx";

interface TOCItem {
    id: string;
    text: string;
    level: number;
}

interface TOCProps {
    toc: TOCItem[];
}

export default function TOC({ toc }: TOCProps) {
    const [isTocOpen, setIsTocOpen] = useState(false);
    const [activeId, setActiveId] = useState<string | null>(null);

    useEffect(() => {
        if (!toc.length) return;

        const handleScroll = () => {
            const scrollY = window.scrollY + 120;
            let current: string | null = toc[0]?.id ?? null;

            for (const item of toc) {
                const el = document.getElementById(item.id);
                if (!el) continue;
                if (el.offsetTop <= scrollY) {
                    current = item.id;
                } else {
                    break;
                }
            }

            setActiveId(current);
        };

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [toc]);

    if (toc.length === 0) return null;

    const rootLevel = toc.reduce((min, item) => Math.min(min, item.level), Infinity);

    const entries = (() => {
        const result: Array<TOCItem & { parentId: string | null }> = [];
        const stack: Array<{ id: string; level: number }> = [];

        for (const item of toc) {
            while (stack.length > 0 && stack[stack.length - 1]!.level >= item.level) {
                stack.pop();
            }

            const parent = stack.length > 0 ? stack[stack.length - 1] : null;
            result.push({ ...item, parentId: parent?.id ?? null });
            stack.push({ id: item.id, level: item.level });
        }

        return result;
    })();

    const parentById = new Map(entries.map((entry) => [entry.id, entry.parentId] as const));

    const activeBranch = (() => {
        const set = new Set<string>();
        let current = activeId;
        while (current) {
            if (set.has(current)) break;
            set.add(current);
            current = parentById.get(current) ?? null;
        }
        return set;
    })();

    const visibleEntries = entries.filter((entry) => {
        if (entry.level === rootLevel) return true;
        if (!entry.parentId) return true;
        if (activeBranch.has(entry.id)) return true;
        return activeBranch.has(entry.parentId);
    });

    const scrollToHeading = (id: string, closeAfter = false) => {
        const el = document.getElementById(id);
        if (!el) return;
        const yOffset = -80;
        const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
        window.scrollTo({ top: y, behavior: "smooth" });
        if (closeAfter) setIsTocOpen(false);
    };

    return (
        <>
            {/* 桌面版（lg+）：Card 側欄目錄 */}
            <nav
                className="hidden lg:block w-full rounded-lg border border-[#f3d5e4] bg-white p-4 shadow-sm"
                aria-label="目錄"
            >
                <h4 className="text-base font-semibold text-[#1e1220] border-b border-[#f3d5e4] pb-2 mb-3">目錄</h4>
                <div className="max-h-[70vh] overflow-y-auto pr-1">
                    {visibleEntries.map((item) => (
                        <div
                            key={item.id}
                            className={clsx(
                                "cursor-pointer py-1.5 pl-3 border-l-2 transition-colors duration-150",
                                activeId === item.id
                                    ? "border-l-pink-400 text-pink-700 font-semibold"
                                    : "border-l-transparent text-[#6b5462] hover:text-[#1e1220] hover:border-l-[#f3d5e4]"
                            )}
                            style={{
                                marginLeft: `${Math.max(0, item.level - rootLevel) * 12}px`,
                                fontSize: `${Math.max(0.8, 1 - (item.level - rootLevel) * 0.08)}rem`,
                            }}
                            onClick={() => scrollToHeading(item.id)}
                            title={item.text}
                        >
                            <Link
                                href={`#${item.id}`}
                                scroll={false}
                                className={clsx(
                                    "block truncate",
                                    item.level === 1 && "font-semibold",
                                    item.level === 2 && "font-medium"
                                )}
                            >
                                {item.text}
                            </Link>
                        </div>
                    ))}
                </div>
            </nav>

            {/* 手機 / 平板（<lg）：保留原本浮動 RWD 目錄 */}
            <div className="fixed bottom-3 right-3 z-50 flex flex-col items-end lg:hidden">
                {/* 小方塊按鈕 */}
                <button
                    onClick={() => setIsTocOpen(!isTocOpen)}
                    className={clsx(
                        "w-12 h-12 rounded-lg shadow-md flex items-center justify-center border",
                        "bg-white border-[#f3d5e4] hover:bg-pink-50 transition-all duration-300",
                        isTocOpen
                            ? "opacity-0 scale-80 rotate-90"
                            : "opacity-100 scale-100"
                    )}
                    title={isTocOpen ? "收起目錄" : "展開目錄"}
                >
                    <FontAwesomeIcon icon={faList} size="lg" className="text-pink-500" />
                </button>

                {/* 展開後的視窗 */}
                <div
                    className={clsx(
                        "bg-white border border-[#f3d5e4] rounded-lg shadow-lg w-64 text-sm",
                        "transition-all duration-300 ease-in-out",
                        isTocOpen
                            ? "opacity-100 translate-y-0"
                            : "opacity-0 translate-y-3 pointer-events-none",
                        "fixed bottom-4 right-4"
                    )}
                >
                    {/* Header */}
                    <div className="flex items-center justify-between p-3 border-b border-[#f3d5e4] bg-pink-50 rounded-t-lg">
                        <div className="flex items-center gap-2">
                            <FontAwesomeIcon icon={faList} className="text-pink-500" />
                            <span className="font-semibold text-[#1e1220]">目錄</span>
                        </div>
                        <button
                            onClick={() => setIsTocOpen(!isTocOpen)}
                            className="text-pink-400 hover:text-pink-600 transition-all duration-200 transform hover:scale-110"
                            title={isTocOpen ? "收起目錄" : "展開目錄"}
                        >
                            <FontAwesomeIcon
                                icon={isTocOpen ? faChevronDown : faChevronUp}
                                className="transition-transform duration-300"
                            />
                        </button>
                    </div>

                    {/* TOC Items */}
                    <div
                        className={clsx(
                            "transition-all duration-300 ease-in-out overflow-hidden",
                            isTocOpen
                                ? "max-h-[50vh] opacity-100"
                                : "max-h-0 opacity-0"
                        )}
                    >
                        <div className="max-h-[50vh] overflow-y-auto p-2">
                            {visibleEntries.map((item) => {
                                const baseLinkClass =
                                    "toc-link block px-1 rounded transition-colors duration-150";
                                const style = clsx(
                                    baseLinkClass,
                                    item.level === 1 && "font-semibold text-[#1e1220]",
                                    item.level === 2 && "font-medium text-[#6b5462]",
                                    item.level >= 3 && "text-[#6b5462]",
                                    activeId === item.id
                                );

                                return (
                                    <div
                                        key={item.id}
                                        className={clsx(
                                            "my-1 cursor-pointer py-2 px-2 rounded transition-colors duration-150 border-l-2",
                                            activeId === item.id
                                                ? "bg-pink-50 border-l-pink-400 text-pink-700"
                                                : "border-l-transparent hover:bg-pink-50 hover:border-l-[#f3d5e4]"
                                        )}
                                        style={{
                                            marginLeft: `${Math.max(0, item.level - rootLevel) * 12}px`,
                                            fontSize: `${Math.max(0.75, 1 - (item.level - rootLevel) * 0.1)}rem`,
                                        }}
                                        onClick={() => scrollToHeading(item.id, true)}
                                        title={item.text}
                                    >
                                        <Link
                                            href={`#${item.id}`}
                                            scroll={false}
                                            className={style}
                                        >
                                            {item.text}
                                        </Link>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Footer */}
                        <div className="px-3 py-2 text-xs text-[#6b5462] border-t border-[#f3d5e4] bg-pink-50 rounded-b-lg">
                            共 {toc.length} 個標題
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
