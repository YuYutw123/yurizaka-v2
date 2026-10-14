"use client";

import { useEffect, useRef, useState } from "react";
import { IconCheck, IconPlaylistAdd, IconPlus } from "@tabler/icons-react";
import type { BookList, BookmarkedBook } from "./types";
import { bookmarks as bmStr } from "@/lib/strings";

type BookListMenuProps = {
    book: BookmarkedBook;
    lists: BookList[];
    onToggle: (list: BookList) => Promise<void>;
    onCreateList: () => void;
};

/** 書籍卡片右上角的「加入書單」多選下拉選單。 */
export default function BookListMenu({ book, lists, onToggle, onCreateList }: BookListMenuProps) {
    const [open, setOpen] = useState(false);
    const [togglingListId, setTogglingListId] = useState<string | null>(null);
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const handleClick = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, [open]);

    const toggle = async (list: BookList) => {
        setTogglingListId(list.id);
        try {
            await onToggle(list);
        } finally {
            setTogglingListId(null);
        }
    };

    return (
        <div className="relative" ref={ref}>
            <button
                onClick={(e) => {
                    e.preventDefault();
                    setOpen((v) => !v);
                }}
                title={bmStr.manageList}
                className={`h-7 w-7 flex items-center justify-center rounded-full border shadow-sm transition hover:scale-110 duration-200 ${
                    book.listIds.length > 0
                        ? "border-pink-300 bg-pink-50 text-pink-600"
                        : "border-pink-100 bg-white text-brand-soft hover:text-pink-600 hover:border-pink-200"
                }`}
            >
                <IconPlaylistAdd size={14} />
            </button>

            {open && (
                <div className="absolute right-0 top-8 z-30 w-48 rounded-xl border border-brand-border bg-white shadow-xl overflow-hidden">
                    <div className="px-3 py-2 text-[10px] text-brand-soft font-semibold uppercase tracking-wide border-b border-brand-border bg-pink-50/50">
                        {bmStr.addToList}
                    </div>
                    {lists.length === 0 ? (
                        <div className="px-3 py-3 text-xs text-brand-soft">{bmStr.noLists}</div>
                    ) : (
                        lists.map((list) => {
                            const inList = book.listIds.includes(list.id);
                            return (
                                <button
                                    key={list.id}
                                    onClick={() => toggle(list)}
                                    disabled={togglingListId !== null}
                                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm hover:bg-pink-50 transition disabled:opacity-50"
                                >
                                    <span
                                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ${
                                            inList ? "bg-pink-500 border-pink-500" : "border-[#d7dee7]"
                                        }`}
                                    >
                                        {inList && <IconCheck size={11} className="text-white" />}
                                    </span>
                                    <span className={`truncate ${inList ? "text-pink-700 font-semibold" : "text-brand-text"}`}>{list.name}</span>
                                </button>
                            );
                        })
                    )}
                    <div className="border-t border-brand-border px-3 py-2">
                        <button
                            onClick={() => {
                                setOpen(false);
                                onCreateList();
                            }}
                            className="flex items-center gap-1 text-xs text-pink-500 hover:text-pink-700 transition"
                        >
                            <IconPlus size={14} />
                            {bmStr.createList}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
