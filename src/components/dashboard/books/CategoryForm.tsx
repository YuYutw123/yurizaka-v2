"use client";

import { useState } from "react";
import { ActionIcon, Button, Group, NumberInput, Select, TextInput } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import { AVAILABLE_COLUMNS, type TypeColumn, type TypeItem } from "./types";
import { dashboard as dashStr } from "@/lib/strings";

export type CategoryPayload = { name: string; sort_order: number; columns: TypeColumn[] };

type CategoryFormProps = {
    /** 編輯中的分類；null 代表新增模式 */
    editing: TypeItem | null;
    onSubmit: (payload: CategoryPayload) => Promise<boolean>;
    onCancel: () => void;
};

/** 新增 / 編輯書籍分類。外層以 key={editing?.id} 重新掛載來載入不同分類。 */
export default function CategoryForm({ editing, onSubmit, onCancel }: CategoryFormProps) {
    const [name, setName] = useState(editing?.name ?? "");
    const [sortOrder, setSortOrder] = useState(editing?.sort_order ?? 0);
    const [columns, setColumns] = useState<TypeColumn[]>(editing?.columns ?? []);
    const [saving, setSaving] = useState(false);

    const updateColumn = (index: number, patch: Partial<TypeColumn>) =>
        setColumns((prev) => prev.map((col, i) => (i === index ? { ...col, ...patch } : col)));

    const submit = async () => {
        if (!name.trim()) {
            alert(dashStr.books.categoryRequireTitle);
            return;
        }
        setSaving(true);
        try {
            const ok = await onSubmit({ name: name.trim(), sort_order: sortOrder, columns });
            if (ok && !editing) {
                setName("");
                setSortOrder(0);
                setColumns([]);
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <div id="category-form-card" className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm space-y-4 scroll-mt-6">
            <h2 className="text-lg font-bold text-brand-text mb-4">{editing ? dashStr.books.editCategory : dashStr.books.addCategory}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
                <TextInput
                    label={dashStr.books.categoryNameLabel}
                    placeholder={dashStr.books.categoryNamePlaceholder}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    radius="md"
                />
                <NumberInput
                    label={dashStr.books.categorySortLabel}
                    placeholder={dashStr.books.categorySortPlaceholder}
                    value={sortOrder}
                    onChange={(val) => setSortOrder(typeof val === "number" ? val : 0)}
                    min={0}
                    radius="md"
                />
            </div>

            <div className="border-t border-pink-50 pt-3">
                <div className="text-md font-bold text-brand-text mb-2">{dashStr.books.categoryColumnsLabel}</div>
                <div className="space-y-2 max-w-2xl">
                    {columns.map((col, index) => (
                        <Group key={index} gap="xs" align="flex-end">
                            <Select
                                label={index === 0 ? dashStr.books.categoryColumnKey : undefined}
                                value={col.key}
                                onChange={(val) => {
                                    const key = val || "title";
                                    updateColumn(index, { key, label: AVAILABLE_COLUMNS.find((k) => k.value === key)?.defaultLabel || "" });
                                }}
                                data={AVAILABLE_COLUMNS}
                                radius="md"
                                className="flex-1"
                            />
                            <TextInput
                                label={index === 0 ? dashStr.books.categoryColumnName : undefined}
                                value={col.label}
                                onChange={(e) => updateColumn(index, { label: e.target.value })}
                                placeholder={dashStr.books.categoryColumnNamePlaceholder}
                                radius="md"
                                className="flex-1"
                                required
                            />
                            <ActionIcon
                                variant="subtle"
                                color="red"
                                onClick={() => setColumns((prev) => prev.filter((_, i) => i !== index))}
                                radius="md"
                                className="mb-[3px]"
                            >
                                <IconTrash size={20} />
                            </ActionIcon>
                        </Group>
                    ))}
                </div>
                <Button
                    variant="light"
                    color="pink"
                    onClick={() => setColumns((prev) => [...prev, { key: "title", label: dashStr.books.columns.title }])}
                    mt="md"
                    radius="md"
                >
                    {dashStr.books.addCategoryColumn}
                </Button>
            </div>

            <Group justify="flex-end" className="pt-2">
                {editing && (
                    <Button variant="subtle" color="gray" radius="md" onClick={onCancel}>
                        {dashStr.books.cancel}
                    </Button>
                )}
                <Button color="pink" radius="md" onClick={submit} loading={saving} disabled={!name.trim()}>
                    {editing ? dashStr.books.saveCategory : dashStr.books.addCategory}
                </Button>
            </Group>
        </div>
    );
}
