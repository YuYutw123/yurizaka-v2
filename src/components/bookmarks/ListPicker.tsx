"use client";

import { useState } from "react";
import { IconBookmarkFilled, IconLock, IconLockOpen, IconShare, IconTrash } from "@tabler/icons-react";
import CreateListForm from "./CreateListForm";
import type { ActiveListId, BookList } from "./types";
import { bookmarks as bmStr } from "@/lib/strings";

type ListPickerProps = {
    lists: BookList[];
    activeListId: ActiveListId;
    totalCount: number;
    uncategorizedCount: number;
    creatingList: boolean;
    onCreatingListChange: (open: boolean) => void;
    onSelect: (id: ActiveListId) => void;
    onCreate: (name: string) => Promise<boolean>;
    onTogglePublic: (list: BookList) => Promise<void>;
    onCopyLink: (list: BookList) => void;
    onDelete: (list: BookList) => Promise<void>;
};

const chipClass = (active: boolean) =>
    `px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition flex items-center gap-1.5 ${
        active ? "bg-pink-500 text-white border-pink-500 shadow-sm" : "bg-white text-brand-text border-brand-border hover:bg-pink-50/50"
    }`;

const rowClass = (active: boolean) =>
    `w-full flex items-center justify-between px-4 py-2 text-sm transition ${
        active ? "bg-pink-50 text-pink-700 font-semibold" : "text-brand-text hover:bg-pink-50/50"
    }`;

/** 書單選擇器：行動端為橫向滑動 chips，桌面端為側邊面板。 */
export default function ListPicker(props: ListPickerProps) {
    const { lists, activeListId, totalCount, uncategorizedCount, creatingList, onCreatingListChange, onSelect, onCreate } = props;
    const [busyListId, setBusyListId] = useState<string | null>(null);

    const runListAction = async (list: BookList, action: (list: BookList) => Promise<void>) => {
        setBusyListId(list.id);
        try {
            await action(list);
        } finally {
            setBusyListId(null);
        }
    };

    return (
        <>
            {/* ── 行動端：書單選擇滑動列 */}
            <div className="md:hidden">
                <div className="flex gap-2 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-none scroll-smooth">
                    <button onClick={() => onSelect("all")} className={chipClass(activeListId === "all")}>
                        {bmStr.allBookmarks} ({totalCount})
                    </button>
                    <button onClick={() => onSelect("uncategorized")} className={chipClass(activeListId === "uncategorized")}>
                        {bmStr.uncategorized} ({uncategorizedCount})
                    </button>
                    {lists.map((list) => (
                        <button key={list.id} onClick={() => onSelect(list.id)} className={chipClass(activeListId === list.id)}>
                            <span>{list.name}</span>
                            {list.is_public && <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />}
                            <span className="opacity-70">({list.book_count})</span>
                        </button>
                    ))}
                    <CreateListForm variant="chip" open={creatingList} onOpenChange={onCreatingListChange} onCreate={onCreate} />
                </div>
            </div>

            {/* ── 桌面端：書單面板 */}
            <aside className="hidden md:block w-52 shrink-0">
                <div className="sticky top-20 rounded-xl border border-brand-border bg-white shadow-sm overflow-hidden">
                    <div className="px-4 pt-4 pb-2 text-xs font-semibold text-brand-muted uppercase tracking-wide">
                        {bmStr.sidebarHeader}
                    </div>

                    <button onClick={() => onSelect("all")} className={rowClass(activeListId === "all")}>
                        <span className="flex items-center gap-2">
                            <IconBookmarkFilled size={20} className="text-pink-400" />
                            {bmStr.allBookmarks}
                        </span>
                        <span className="text-xs text-brand-soft">{totalCount}</span>
                    </button>

                    <button onClick={() => onSelect("uncategorized")} className={rowClass(activeListId === "uncategorized")}>
                        <span>{bmStr.uncategorized}</span>
                        <span className="text-xs text-brand-soft">{uncategorizedCount}</span>
                    </button>

                    {lists.map((list) => (
                        <div key={list.id} className="group relative">
                            <button onClick={() => onSelect(list.id)} className={rowClass(activeListId === list.id)}>
                                <span className="truncate max-w-[90px] text-left">{list.name}</span>
                                <div className="flex items-center gap-1">
                                    {list.is_public && (
                                        <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" title={bmStr.publicBadge} />
                                    )}
                                    <span className="text-xs text-brand-soft">{list.book_count}</span>
                                </div>
                            </button>

                            {/* hover 操作按鈕 */}
                            <div className="absolute right-1 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-0.5 bg-white/95 backdrop-blur-sm rounded pl-1">
                                <button
                                    onClick={() => runListAction(list, props.onTogglePublic)}
                                    disabled={busyListId === list.id}
                                    title={bmStr.shareStatusTitle(list.is_public)}
                                    className="p-1 rounded text-brand-soft hover:text-pink-600 transition disabled:opacity-50"
                                >
                                    {list.is_public ? <IconLockOpen size={13} /> : <IconLock size={13} />}
                                </button>
                                {list.is_public && (
                                    <button
                                        onClick={() => props.onCopyLink(list)}
                                        title={bmStr.copyShareLink}
                                        className="p-1 rounded text-brand-soft hover:text-pink-600 transition"
                                    >
                                        <IconShare size={13} />
                                    </button>
                                )}
                                <button
                                    onClick={() => runListAction(list, props.onDelete)}
                                    disabled={busyListId === list.id}
                                    title={bmStr.deleteList}
                                    className="p-1 rounded text-brand-soft hover:text-rose-500 transition disabled:opacity-50"
                                >
                                    <IconTrash size={13} />
                                </button>
                            </div>
                        </div>
                    ))}

                    <div className="px-4 py-3 border-t border-brand-border">
                        <CreateListForm variant="panel" open={creatingList} onOpenChange={onCreatingListChange} onCreate={onCreate} />
                    </div>
                </div>
            </aside>
        </>
    );
}
