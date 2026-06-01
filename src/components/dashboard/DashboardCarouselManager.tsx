"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
    closestCenter,
    DndContext,
    type DragEndEvent,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from "@dnd-kit/core";
import {
    arrayMove,
    SortableContext,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { IconGripVertical } from "@tabler/icons-react";
import type { CarouselDisplay } from "@/types/carousel";
import { dashboard as dashStr } from "@/lib/strings";

interface DashboardCarouselManagerProps {
    initialCarousels: CarouselDisplay[];
}

type SortableItemProps = {
    item: CarouselDisplay;
    onDelete: (id: string, title: string) => void;
    deletingId: string | null;
    onPreview: (url: string, title: string) => void;
};

function SortableItem({ item, onDelete, deletingId, onPreview }: SortableItemProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: item.id,
    });

    const style: React.CSSProperties = {
        transform: CSS.Transform.toString(transform),
        transition,
    };

    return (
        <article
            ref={setNodeRef}
            style={style}
            className={`rounded-xl border border-[#f3d5e4] px-4 py-3 text-sm text-[#6b5462] transition-shadow ${isDragging ? "shadow-[0_6px_18px_rgba(41,73,128,0.18)] opacity-80" : ""
                }`}
            {...attributes}
        >
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            className="cursor-grab text-[#a48a99]"
                            aria-label={dashStr.carousel.dragSortLabel(item.title)}
                            {...listeners}
                        >
                            <IconGripVertical size={18} stroke={1.5} />
                        </button>
                        <p className="font-semibold text-[#2d1c26]">{item.title}</p>
                    </div>
                    <p className="mt-1 text-xs text-[#8c7382]">{item.link_to || dashStr.carousel.noLink}</p>
                    {item.tags.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2 text-xs text-[#6b5462]">
                            {item.tags.map((tag) => (
                                <span
                                    key={tag}
                                    className="rounded-full bg-pink-50 border border-pink-100 px-2 py-0.5 text-[10px] text-pink-700 font-semibold"
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
                {item.image_url && (
                    <button
                        type="button"
                        onClick={() => onPreview(item.image_url!, item.title)}
                        className="shrink-0 overflow-hidden rounded-lg border border-[#f3d5e4]"
                        aria-label={dashStr.carousel.previewLabel(item.title)}
                    >
                        <img
                            src={item.image_url}
                            alt={item.title}
                            className="h-30 md:h-20 w-full md:w-36 object-cover"
                        />
                    </button>
                )}
            </div>
            <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#6b5462]">
                <Link href={`/dashboard/carousels/${item.id}`} className="hover:text-pink-600 transition">
                    {dashStr.carousel.edit}
                </Link>
                {item.link_to && (
                    <a
                        href={item.link_to}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:text-pink-600 transition"
                    >
                        {dashStr.carousel.openLink}
                    </a>
                )}
                <button
                    type="button"
                    onClick={() => onDelete(item.id, item.title)}
                    disabled={deletingId === item.id}
                    className="hover:text-rose-600 transition disabled:opacity-50 cursor-pointer"
                >
                    {deletingId === item.id ? dashStr.carousel.deleting : dashStr.carousel.delete}
                </button>
            </div>
        </article>
    );
}

export default function DashboardCarouselManager({
    initialCarousels,
}: DashboardCarouselManagerProps) {
    const router = useRouter();
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [items, setItems] = useState<CarouselDisplay[]>(initialCarousels);
    const [reorderError, setReorderError] = useState<string | null>(null);
    const [isReordering, setIsReordering] = useState(false);
    const [preview, setPreview] = useState<{ url: string; title: string } | null>(null);

    useEffect(() => {
        setItems(initialCarousels);
    }, [initialCarousels]);

    const orderedIds = useMemo(() => items.map((item) => item.id), [items]);
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor)
    );

    async function handleDelete(id: string, title: string) {
        if (!confirm(dashStr.carousel.deleteConfirm(title))) return;
        setDeletingId(id);
        const res = await fetch(`/api/carousels/${id}`, { method: "DELETE" });
        setDeletingId(null);
        if (!res.ok) {
            alert(dashStr.carousel.deleteFailed);
            return;
        }
        router.refresh();
    }

    async function persistOrder(nextItems: CarouselDisplay[]) {
        setIsReordering(true);
        setReorderError(null);
        try {
            const res = await fetch("/api/carousels/reorder", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderedIds: nextItems.map((item) => item.id) }),
            });
            if (!res.ok) {
                const payload = await res.json().catch(() => null);
                throw new Error(payload?.message || dashStr.carousel.reorderFailed);
            }
            router.refresh();
        } catch (error) {
            const message = error instanceof Error ? error.message : dashStr.carousel.reorderFailed;
            setReorderError(message);
            setItems(initialCarousels);
        } finally {
            setIsReordering(false);
        }
    }

    function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event;
        if (!over || active.id === over.id) return;

        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        if (oldIndex === -1 || newIndex === -1) return;

        const nextItems = arrayMove(items, oldIndex, newIndex);
        setItems(nextItems);
        persistOrder(nextItems);
    }

    return (
        <div className="space-y-8">
            <div className="mb-6 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.carousel.pageTitle}</h1>
                <p className="mt-1 text-sm text-[#8c7382]">{dashStr.carousel.pageDesc}</p>
            </div>

            <section className="rounded-2xl border border-[#f3d5e4] bg-white p-6 shadow-sm space-y-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center md:justify-between">
                    <div className="text-sm text-[#6b5462]">
                        {dashStr.carousel.totalCount(items.length)}
                        {isReordering && <span className="ml-2 text-[#8c7382]">{dashStr.carousel.reorderSaving}</span>}
                    </div>
                    <Link
                        href="/dashboard/carousels/new"
                        className="rounded-lg bg-pink-900 px-4 py-2 text-sm font-medium text-white text-center"
                    >
                        {dashStr.carousel.addCarousel}
                    </Link>
                </div>

                {reorderError && (
                    <p className="text-sm text-red-500">{reorderError}</p>
                )}

                {items.length === 0 ? (
                    <p className="text-sm text-[#6b5462]">{dashStr.carousel.noCarousels}</p>
                ) : (
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={orderedIds}
                            strategy={verticalListSortingStrategy}
                        >
                            <div className="space-y-4">
                                {items.map((item) => (
                                    <SortableItem
                                        key={item.id}
                                        item={item}
                                        onDelete={handleDelete}
                                        deletingId={deletingId}
                                        onPreview={(url, title) =>
                                            setPreview({ url, title })
                                        }
                                    />
                                ))}
                            </div>
                        </SortableContext>
                    </DndContext>
                )}
            </section>

            {preview && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                    onClick={() => setPreview(null)}
                >
                    <div
                        className="relative max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-2xl bg-white"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-[#f3d5e4] px-4 py-3">
                            <p className="text-sm font-semibold text-[#2d1c26]">{preview.title}</p>
                            <button
                                type="button"
                                onClick={() => setPreview(null)}
                                className="rounded-lg border border-[#f3d5e4] px-2 py-1 text-xs text-[#6b5462]"
                            >
                                {dashStr.carousel.close}
                            </button>
                        </div>
                        <div className="max-h-[80vh] overflow-auto bg-black">
                            <img
                                src={preview.url}
                                alt={preview.title}
                                className="h-auto w-full object-contain"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
