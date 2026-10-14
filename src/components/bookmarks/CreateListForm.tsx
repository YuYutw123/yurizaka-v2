"use client";

import { useState } from "react";
import { IconPlaylistAdd, IconPlus } from "@tabler/icons-react";
import { bookmarks as bmStr } from "@/lib/strings";
import Button from "@/components/ui/Button";
import { ToggleChip } from "@/components/ui/Chip";
import { inputClass } from "@/components/ui/fieldStyles";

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
                <ToggleChip active={false} onClick={() => onOpenChange(true)}>
                    <IconPlus size={12} />
                    {bmStr.createList}
                </ToggleChip>
            );
        }
        return (
            <div className="flex shrink-0 items-center gap-1.5 rounded-full border border-pink-300 bg-white px-2.5 py-1 shadow-sm">
                <input
                    autoFocus
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={bmStr.listNamePlaceholder}
                    className="w-24 bg-transparent text-xs text-brand-text placeholder:text-[#c9a8b8] focus:outline-none"
                />
                <Button variant="ghost" size="xs" className="px-1.5! py-0.5! text-pink-600" onClick={submit} loading={saving}>
                    {bmStr.create}
                </Button>
                <Button variant="ghost" size="xs" className="px-1.5! py-0.5!" onClick={close}>
                    {bmStr.cancel}
                </Button>
            </div>
        );
    }

    if (!open) {
        return (
            <Button variant="ghost" size="xs" fullWidth className="justify-start!" icon={<IconPlaylistAdd size={16} />} onClick={() => onOpenChange(true)}>
                {bmStr.createList}
            </Button>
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
                className={inputClass({ size: "xs" })}
            />
            <div className="flex gap-1.5">
                <Button variant="primary" size="xs" fullWidth className="flex-1" onClick={submit} loading={saving}>
                    {bmStr.create}
                </Button>
                <Button size="xs" fullWidth className="flex-1" onClick={close}>
                    {bmStr.cancel}
                </Button>
            </div>
        </div>
    );
}
