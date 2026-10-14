"use client";

import { useState } from "react";
import { IconPlaylistAdd, IconPlus } from "@tabler/icons-react";
import { bookmarks as bmStr } from "@/lib/strings";

type CreateListFormProps = {
    /** chip：行動端橫向滑動列；panel：桌面端側邊面板 */
    variant: "chip" | "panel";
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onCreate: (name: string) => Promise<boolean>;
};

export default function CreateListForm({ variant, open, onOpenChange, onCreate }: CreateListFormProps) {
    const [name, setName] = useState("");
    const [saving, setSaving] = useState(false);

    const close = () => {
        onOpenChange(false);
        setName("");
    };

    const submit = async () => {
        if (!name.trim() || saving) return;
        setSaving(true);
        try {
            if (await onCreate(name.trim())) close();
        } finally {
            setSaving(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter") void submit();
        if (e.key === "Escape") close();
    };

    if (variant === "chip") {
        if (!open) {
            return (
                <button
                    onClick={() => onOpenChange(true)}
                    className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-white px-3 py-1.5 text-xs font-medium text-brand-soft hover:text-pink-600 transition shrink-0"
                >
                    <IconPlus size={12} />
                    {bmStr.createList}
                </button>
            );
        }
        return (
            <div className="flex items-center gap-1.5 bg-white border border-brand-border rounded-full px-2.5 py-1 shrink-0">
                <input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={bmStr.listNamePlaceholder}
                    className="w-20 bg-transparent text-xs text-brand-text focus:outline-none"
                />
                <button
                    onClick={submit}
                    disabled={saving}
                    className="text-xs font-semibold text-pink-500 hover:text-pink-600 disabled:opacity-50"
                >
                    {saving ? bmStr.creating : bmStr.create}
                </button>
                <button onClick={close} className="text-xs text-brand-muted hover:text-pink-600">
                    {bmStr.cancel}
                </button>
            </div>
        );
    }

    if (!open) {
        return (
            <button
                onClick={() => onOpenChange(true)}
                className="flex w-full items-center gap-1 text-xs text-brand-soft hover:text-pink-600 transition"
            >
                <IconPlaylistAdd size={20} />
                {bmStr.createList}
            </button>
        );
    }
    return (
        <div className="flex flex-col gap-2">
            <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={bmStr.listNamePlaceholder}
                className="w-full rounded-lg border border-brand-border px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-pink-300"
            />
            <div className="flex gap-1">
                <button
                    onClick={submit}
                    disabled={saving}
                    className="flex-1 rounded-lg bg-pink-500 py-1 text-xs font-semibold text-white hover:bg-pink-600 disabled:opacity-50 transition"
                >
                    {saving ? bmStr.creating : bmStr.create}
                </button>
                <button
                    onClick={close}
                    className="flex-1 rounded-lg border border-brand-border py-1 text-xs text-brand-muted hover:bg-pink-50 transition"
                >
                    {bmStr.cancel}
                </button>
            </div>
        </div>
    );
}
