"use client";

import { useState } from "react";
import { IconLock, IconLockOpen, IconPencil, IconShare, IconTrash } from "@tabler/icons-react";
import type { BookList } from "./types";
import { bookmarks as bmStr } from "@/lib/strings";

type ActiveListPanelProps = {
    list: BookList;
    onRename: (name: string) => Promise<boolean>;
    onSaveDescription: (description: string) => Promise<boolean>;
    onTogglePublic: () => Promise<void>;
    onCopyLink: () => void;
    onDelete: () => Promise<void>;
};

const actionButton =
    "inline-flex items-center gap-1 rounded-xl border border-pink-100 bg-white px-3 py-1.5 text-xs font-semibold text-pink-700 hover:bg-pink-50 hover:border-pink-200 transition disabled:opacity-50";

/** 選取自訂書單時顯示的詳情卡：名稱、描述、公開狀態與刪除。 */
export default function ActiveListPanel({ list, onRename, onSaveDescription, onTogglePublic, onCopyLink, onDelete }: ActiveListPanelProps) {
    const [editingName, setEditingName] = useState(false);
    const [nameValue, setNameValue] = useState("");
    const [savingName, setSavingName] = useState(false);

    const [editingDesc, setEditingDesc] = useState(false);
    const [descValue, setDescValue] = useState("");
    const [savingDesc, setSavingDesc] = useState(false);

    const [busy, setBusy] = useState(false);

    const saveName = async () => {
        if (!nameValue.trim()) return;
        setSavingName(true);
        try {
            if (await onRename(nameValue)) setEditingName(false);
        } finally {
            setSavingName(false);
        }
    };

    const saveDescription = async () => {
        setSavingDesc(true);
        try {
            if (await onSaveDescription(descValue)) setEditingDesc(false);
        } finally {
            setSavingDesc(false);
        }
    };

    const run = async (action: () => Promise<void>) => {
        setBusy(true);
        try {
            await action();
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="mb-6 rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-pink-50">
                <div className="flex items-center gap-3">
                    {editingName ? (
                        <div className="flex items-center gap-2">
                            <input
                                autoFocus
                                value={nameValue}
                                onChange={(e) => setNameValue(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") void saveName();
                                    if (e.key === "Escape") setEditingName(false);
                                }}
                                className="rounded-lg border border-brand-border px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-pink-300 w-48"
                            />
                            <button onClick={saveName} disabled={savingName} className="text-xs font-semibold text-pink-600 hover:text-pink-700">
                                {savingName ? bmStr.saving : bmStr.save}
                            </button>
                            <button onClick={() => setEditingName(false)} className="text-xs text-brand-soft hover:text-brand-muted">
                                {bmStr.cancel}
                            </button>
                        </div>
                    ) : (
                        <div className="group flex items-center gap-2">
                            <h2 className="text-xl font-bold text-brand-text">{list.name}</h2>
                            <button
                                onClick={() => {
                                    setEditingName(true);
                                    setNameValue(list.name);
                                }}
                                className="opacity-0 group-hover:opacity-100 p-1 text-brand-soft hover:text-pink-600 transition"
                            >
                                <IconPencil size={16} />
                            </button>
                        </div>
                    )}
                    {list.is_public ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 border border-green-100">
                            <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                            {bmStr.publicBadge}
                        </span>
                    ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-pink-50/50 px-2.5 py-0.5 text-xs font-medium text-pink-700 border border-pink-100">
                            <span className="w-1.5 h-1.5 rounded-full bg-pink-400" />
                            {bmStr.privateBadge}
                        </span>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => run(onTogglePublic)} disabled={busy} className={actionButton}>
                        {list.is_public ? <IconLock size={14} /> : <IconLockOpen size={14} />}
                        {list.is_public ? bmStr.setPrivate : bmStr.setPublic}
                    </button>
                    {list.is_public && (
                        <button onClick={onCopyLink} className={actionButton}>
                            <IconShare size={14} />
                            {bmStr.copyLink}
                        </button>
                    )}
                    <button
                        onClick={() => run(onDelete)}
                        disabled={busy}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-100 bg-rose-50/20 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition disabled:opacity-50"
                    >
                        <IconTrash size={14} />
                        {bmStr.deleteList}
                    </button>
                </div>
            </div>

            <div className="mt-4">
                <p className="text-xs font-bold text-[#8c7382] mb-1">{bmStr.listDescription}</p>
                {editingDesc ? (
                    <div className="flex flex-col gap-2">
                        <textarea
                            autoFocus
                            value={descValue}
                            onChange={(e) => setDescValue(e.target.value)}
                            rows={3}
                            placeholder={bmStr.descPlaceholder}
                            className="w-full resize-none rounded-xl border border-brand-border px-3 py-2 text-sm text-brand-text focus:outline-none focus:ring-1 focus:ring-pink-300"
                        />
                        <div className="flex gap-2 justify-end">
                            <button
                                onClick={saveDescription}
                                disabled={savingDesc}
                                className="rounded-xl bg-pink-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-pink-600 disabled:opacity-50 transition"
                            >
                                {savingDesc ? bmStr.saving : bmStr.save}
                            </button>
                            <button
                                onClick={() => setEditingDesc(false)}
                                className="rounded-xl border border-brand-border px-4 py-1.5 text-xs text-brand-muted hover:bg-pink-50 transition"
                            >
                                {bmStr.cancel}
                            </button>
                        </div>
                    </div>
                ) : (
                    <button
                        onClick={() => {
                            setEditingDesc(true);
                            setDescValue(list.description ?? "");
                        }}
                        className="w-full text-left text-sm text-brand-muted hover:text-pink-600 transition leading-relaxed py-2 px-3 border border-dashed border-pink-100 hover:border-pink-300 rounded-xl bg-pink-50/10 hover:bg-pink-50/20"
                    >
                        {list.description || bmStr.addListDesc}
                    </button>
                )}
            </div>
        </div>
    );
}
