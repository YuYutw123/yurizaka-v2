"use client";

import { useState } from "react";
import { IconBookmarkFilled, IconBookmarkOff, IconCheck, IconFolderOpen, IconPlus } from "@tabler/icons-react";
import { books as bookStr, bookmarks as bmStr } from "@/lib/strings";

export interface FolderOption {
    id: string;
    name: string;
}

type BookmarkFolderPickerProps = {
    /** add：尚未收藏，勾選後按確認一次加入；manage：已收藏，勾選即時加入 / 移出 */
    mode: "add" | "manage";
    lists: FolderOption[];
    listsLoading: boolean;
    checkedIds: string[];
    /** manage 模式下正在切換中的收藏夾 */
    busyListId: string | null;
    submitting: boolean;
    onToggle: (listId: string) => void;
    onCreateFolder: (name: string) => Promise<boolean>;
    onConfirm: () => void;
    onUnbookmark: () => void;
};

const spinner = "animate-spin rounded-full border-2 border-pink-200 border-t-pink-500";

export default function BookmarkFolderPicker(props: BookmarkFolderPickerProps) {
    const { mode, lists, listsLoading, checkedIds, busyListId, submitting, onToggle } = props;
    const [creating, setCreating] = useState(false);
    const [name, setName] = useState("");
    const [saving, setSaving] = useState(false);

    const closeCreate = () => {
        setCreating(false);
        setName("");
    };

    const createFolder = async () => {
        if (!name.trim() || saving) return;
        setSaving(true);
        try {
            if (await props.onCreateFolder(name.trim())) closeCreate();
        } finally {
            setSaving(false);
        }
    };

    const canUnbookmark = checkedIds.length === 0;

    return (
        <div className="w-60 overflow-hidden rounded-2xl">
            <div className="px-4 py-3 border-b border-brand-line bg-gradient-to-r from-pink-50/60 to-white flex items-center gap-2">
                <IconFolderOpen size={15} className="text-pink-400" />
                <span className="text-xs font-bold text-brand-text">{mode === "manage" ? bookStr.manageFolders : bookStr.selectFolder}</span>
            </div>

            <div className="max-h-44 overflow-y-auto">
                {listsLoading ? (
                    <div className="flex justify-center py-4">
                        <div className={`h-5 w-5 ${spinner}`} />
                    </div>
                ) : lists.length === 0 ? (
                    <p className="px-4 py-3 text-xs text-brand-soft">{bookStr.noListsYet}</p>
                ) : (
                    lists.map((list) => {
                        const checked = checkedIds.includes(list.id);
                        const busy = busyListId === list.id;
                        return (
                            <button
                                key={list.id}
                                type="button"
                                onClick={() => onToggle(list.id)}
                                disabled={busyListId !== null || submitting}
                                className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm hover:bg-pink-50 transition text-left disabled:opacity-60"
                            >
                                <span
                                    className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ${
                                        checked ? "bg-pink-500 border-pink-500" : "border-[#d7dee7]"
                                    }`}
                                >
                                    {busy ? <span className={`h-2.5 w-2.5 ${spinner}`} /> : checked && <IconCheck size={11} className="text-white" />}
                                </span>
                                <span className={`truncate ${checked ? "text-pink-700 font-semibold" : "text-brand-text"}`}>{list.name}</span>
                            </button>
                        );
                    })
                )}
            </div>

            <div className="border-t border-brand-line px-4 py-2.5">
                {creating ? (
                    <div className="flex flex-col gap-1.5">
                        <input
                            autoFocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") void createFolder();
                                if (e.key === "Escape") closeCreate();
                            }}
                            placeholder={bookStr.folderNamePlaceholder}
                            className="w-full rounded-lg border border-brand-border px-2.5 py-1.5 text-xs text-brand-text placeholder:text-[#c9a8b8] focus:outline-none focus:ring-1 focus:ring-pink-300"
                        />
                        <div className="flex gap-1.5">
                            <button
                                type="button"
                                onClick={createFolder}
                                disabled={saving || !name.trim()}
                                className="flex-1 rounded-lg bg-pink-500 py-1 text-xs font-semibold text-white hover:bg-pink-600 disabled:opacity-50 transition"
                            >
                                {saving ? bmStr.creating : bookStr.createAndAdd}
                            </button>
                            <button
                                type="button"
                                onClick={closeCreate}
                                className="flex-1 rounded-lg border border-brand-border py-1 text-xs text-brand-muted hover:bg-pink-50 transition"
                            >
                                {bmStr.cancel}
                            </button>
                        </div>
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={() => setCreating(true)}
                        className="flex items-center gap-1 text-xs text-brand-soft hover:text-pink-600 transition"
                    >
                        <IconPlus size={14} />
                        {bookStr.createNewFolder}
                    </button>
                )}
            </div>

            <div className="px-4 pb-3">
                {mode === "add" ? (
                    <button
                        type="button"
                        onClick={props.onConfirm}
                        disabled={submitting}
                        className="w-full rounded-xl bg-pink-500 py-2 text-sm font-bold text-white hover:bg-pink-600 disabled:opacity-50 transition shadow-sm flex items-center justify-center gap-1.5"
                    >
                        {submitting ? (
                            <span className="h-4 w-4 animate-spin rounded-full border-2 border-pink-200 border-t-white" />
                        ) : (
                            <>
                                <IconBookmarkFilled size={15} />
                                {checkedIds.length > 0 ? bookStr.bookmarkWithFolders(checkedIds.length) : bookStr.bookmark}
                            </>
                        )}
                    </button>
                ) : (
                    <>
                        <button
                            type="button"
                            onClick={props.onUnbookmark}
                            disabled={submitting || !canUnbookmark || busyListId !== null}
                            className="w-full rounded-xl border border-rose-100 bg-white py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50 transition flex items-center justify-center gap-1.5"
                        >
                            {submitting ? (
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-rose-200 border-t-rose-500" />
                            ) : (
                                <>
                                    <IconBookmarkOff size={15} />
                                    {bookStr.unbookmark}
                                </>
                            )}
                        </button>
                        {!canUnbookmark && <p className="mt-1.5 text-[11px] leading-4 text-brand-soft">{bookStr.removeBookmarkHint}</p>}
                    </>
                )}
            </div>
        </div>
    );
}
