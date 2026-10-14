"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Group, Loader, Text } from "@mantine/core";
import { arrayMove } from "@dnd-kit/sortable";
import type { DragEndEvent } from "@dnd-kit/core";
import CategoryForm, { type CategoryPayload } from "./CategoryForm";
import CategorySortableTable from "./CategorySortableTable";
import type { TypeItem } from "./types";
import { dashboard as dashStr } from "@/lib/strings";

type CategoriesTabProps = {
    types: TypeItem[];
    loading: boolean;
    setTypes: (types: TypeItem[]) => void;
    refetch: () => Promise<void>;
};

const JSON_HEADERS = { "Content-Type": "application/json" };

export default function CategoriesTab({ types, loading, setTypes, refetch }: CategoriesTabProps) {
    const router = useRouter();
    const [editingType, setEditingType] = useState<TypeItem | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [reordering, setReordering] = useState(false);

    const afterChange = () => {
        void refetch();
        router.refresh();
    };

    const handleSave = async (payload: CategoryPayload): Promise<boolean> => {
        try {
            const res = await fetch(editingType ? `/api/books/types/${editingType.id}` : "/api/books/types", {
                method: editingType ? "PUT" : "POST",
                headers: JSON_HEADERS,
                body: JSON.stringify(payload),
            });
            if (!res.ok) {
                const err = await res.json();
                alert((err as { error?: string }).error || dashStr.books.categorySaveFailed);
                return false;
            }
            setEditingType(null);
            afterChange();
            return true;
        } catch {
            alert(dashStr.books.categorySaveFailed);
            return false;
        }
    };

    const handleDelete = async (type: TypeItem) => {
        if (!confirm(dashStr.books.deleteCategoryConfirm(type.name))) return;
        setDeletingId(type.id);
        try {
            const res = await fetch(`/api/books/types/${type.id}`, { method: "DELETE" });
            if (res.ok) {
                afterChange();
            } else {
                const err = await res.json();
                alert((err as { error?: string }).error || dashStr.books.categoryDeleteFailed);
            }
        } catch {
            alert(dashStr.books.categoryDeleteFailed);
        } finally {
            setDeletingId(null);
        }
    };

    const handleEdit = (type: TypeItem) => {
        setEditingType(type);
        document.getElementById("category-form-card")?.scrollIntoView({ behavior: "smooth" });
    };

    const handleDragEnd = async ({ active, over }: DragEndEvent) => {
        if (!over || active.id === over.id) return;
        const oldIndex = types.findIndex((item) => item.id === active.id);
        const newIndex = types.findIndex((item) => item.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        const nextList = arrayMove(types, oldIndex, newIndex);
        setTypes(nextList);

        setReordering(true);
        try {
            const res = await fetch("/api/books/types/reorder", {
                method: "POST",
                headers: JSON_HEADERS,
                body: JSON.stringify({ orderedIds: nextList.map((item) => item.id) }),
            });
            if (res.ok) {
                afterChange();
            } else {
                alert(dashStr.books.categoryUpdateSortFailed);
                void refetch();
            }
        } catch {
            alert(dashStr.books.categoryUpdateSortFailed);
            void refetch();
        } finally {
            setReordering(false);
        }
    };

    return (
        <div className="space-y-6">
            <CategoryForm key={editingType?.id ?? "new"} editing={editingType} onSubmit={handleSave} onCancel={() => setEditingType(null)} />

            <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-sm space-y-4">
                <Group justify="space-between" align="center">
                    <div>
                        <h2 className="text-lg font-bold text-brand-text mb-2">{dashStr.books.categoryListAndSort}</h2>
                        <p className="text-sm text-brand-muted mb-4">{dashStr.books.categorySortHint}</p>
                    </div>
                    {reordering && (
                        <Text size="sm" c="dimmed">
                            {dashStr.books.categorySavingSort}
                        </Text>
                    )}
                </Group>

                {loading && types.length === 0 ? (
                    <div className="flex h-30 items-center justify-center">
                        <Loader color="pink" />
                    </div>
                ) : types.length === 0 ? (
                    <div className="text-center p-6 text-brand-muted border border-dashed rounded-lg">{dashStr.books.noCategories}</div>
                ) : (
                    <CategorySortableTable
                        types={types}
                        onDragEnd={handleDragEnd}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        deletingId={deletingId}
                    />
                )}
            </div>
        </div>
    );
}
