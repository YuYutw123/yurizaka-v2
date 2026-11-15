"use client";

import { useState } from "react";
import { IconLock, IconLockOpen, IconPencil, IconShare, IconTrash } from "@tabler/icons-react";
import type { BookList } from "./types";
import { bookmarks as bmStr } from "@/lib/strings";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import IconButton from "@/components/ui/IconButton";
import { inputClass } from "@/components/ui/fieldStyles";

type ActiveListPanelProps = {
    list: BookList;
    onRename: (name: string) => Promise<boolean>;
    onSaveDescription: (description: string) => Promise<boolean>;
    onTogglePublic: () => Promise<void>;
    onCopyLink: () => void;
    onDelete: () => Promise<void>;
};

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
                                className={inputClass({ className: "w-48!" })}
                            />
                            <Button variant="primary" onClick={saveName} loading={savingName}>
                                {bmStr.save}
                            </Button>
                            <Button onClick={() => setEditingName(false)}>{bmStr.cancel}</Button>
                        </div>
                    ) : (
                        <div className="group flex items-center gap-2">
                            <h2 className="text-xl font-bold text-brand-text">{list.name}</h2>
                            <IconButton
                                label={bmStr.editListName}
                                size="xs"
                                className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
                                onClick={() => {
                                    setEditingName(true);
                                    setNameValue(list.name);
                                }}
                            >
                                <IconPencil size={13} />
                            </IconButton>
                        </div>
                    )}
                    {list.is_public ? (
                        <Chip tone="success" icon={<span className="h-1.5 w-1.5 rounded-full bg-green-500" />}>
                            {bmStr.publicBadge}
                        </Chip>
                    ) : (
                        <Chip icon={<span className="h-1.5 w-1.5 rounded-full bg-pink-400" />}>{bmStr.privateBadge}</Chip>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        onClick={() => run(onTogglePublic)}
                        disabled={busy}
                        icon={list.is_public ? <IconLock size={14} /> : <IconLockOpen size={14} />}
                    >
                        {list.is_public ? bmStr.setPrivate : bmStr.setPublic}
                    </Button>
                    {list.is_public && (
                        <Button onClick={onCopyLink} icon={<IconShare size={14} />}>
                            {bmStr.copyLink}
                        </Button>
                    )}
                    <Button variant="danger" onClick={() => run(onDelete)} disabled={busy} icon={<IconTrash size={14} />}>
                        {bmStr.deleteList}
                    </Button>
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
                            className={inputClass({ className: "resize-none" })}
                        />
                        <div className="flex gap-2 justify-end">
                            <Button variant="primary" onClick={saveDescription} loading={savingDesc}>
                                {bmStr.save}
                            </Button>
                            <Button onClick={() => setEditingDesc(false)}>{bmStr.cancel}</Button>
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
