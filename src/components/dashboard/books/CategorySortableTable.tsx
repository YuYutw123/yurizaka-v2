"use client";

import { ActionIcon, Group, Table } from "@mantine/core";
import { IconGripVertical, IconPencil, IconTrash } from "@tabler/icons-react";
import { closestCenter, DndContext, type DragEndEvent, KeyboardSensor, PointerSensor, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { TypeItem } from "./types";
import { dashboard as dashStr } from "@/lib/strings";

type RowActions = {
    onEdit: (type: TypeItem) => void;
    onDelete: (type: TypeItem) => void;
    deletingId: string | null;
};

function SortableRow({ type, onEdit, onDelete, deletingId }: RowActions & { type: TypeItem }) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: type.id });
    const colsText = (type.columns || []).map((c) => `${c.label} (${c.key})`).join("、 ");

    return (
        <Table.Tr
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            className={isDragging ? "bg-pink-50/50" : ""}
        >
            <Table.Td style={{ width: 40 }}>
                <button
                    type="button"
                    className="cursor-grab text-brand-soft p-1 hover:text-pink-600 transition"
                    aria-label={dashStr.carousel.dragSortLabel(type.name)}
                    {...listeners}
                    {...attributes}
                >
                    <IconGripVertical size={16} />
                </button>
            </Table.Td>
            <Table.Td className="font-semibold text-brand-text">{type.name}</Table.Td>
            <Table.Td style={{ width: 80 }}>{type.sort_order}</Table.Td>
            <Table.Td className="text-xs text-brand-muted max-w-md truncate" title={colsText}>
                {colsText || "—"}
            </Table.Td>
            <Table.Td style={{ width: 100 }}>
                <Group gap="xs" wrap="nowrap">
                    <ActionIcon variant="subtle" color="pink" title={dashStr.books.editCategory} onClick={() => onEdit(type)}>
                        <IconPencil size={20} />
                    </ActionIcon>
                    <ActionIcon
                        variant="subtle"
                        color="red"
                        title={dashStr.books.delete}
                        onClick={() => onDelete(type)}
                        disabled={deletingId === type.id}
                    >
                        <IconTrash size={20} />
                    </ActionIcon>
                </Group>
            </Table.Td>
        </Table.Tr>
    );
}

type CategorySortableTableProps = RowActions & {
    types: TypeItem[];
    onDragEnd: (event: DragEndEvent) => void;
};

export default function CategorySortableTable({ types, onDragEnd, ...rowActions }: CategorySortableTableProps) {
    const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));

    return (
        <div className="relative overflow-x-auto">
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <Table verticalSpacing="sm" style={{ minWidth: 800 }}>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th style={{ width: 40 }} />
                            <Table.Th>{dashStr.books.columns.title}</Table.Th>
                            <Table.Th style={{ width: 80 }}>{dashStr.books.columns.order}</Table.Th>
                            <Table.Th>{dashStr.books.columns.listLabel}</Table.Th>
                            <Table.Th style={{ width: 100 }}>{dashStr.books.columns.actions}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                        <SortableContext items={types.map((t) => t.id)} strategy={verticalListSortingStrategy}>
                            {types.map((type) => (
                                <SortableRow key={type.id} type={type} {...rowActions} />
                            ))}
                        </SortableContext>
                    </Table.Tbody>
                </Table>
            </DndContext>
        </div>
    );
}
