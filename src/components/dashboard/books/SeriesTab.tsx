"use client";

import { useState } from "react";
import { Loader, Modal, TextInput } from "@mantine/core";
import { IconChevronDown, IconEdit, IconSearch, IconTrash } from "@tabler/icons-react";
import Button from "@/components/ui/Button";
import ConfirmModal from "@/components/ui/ConfirmModal";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import IconButton from "@/components/ui/IconButton";
import SeriesBooksPanel from "./SeriesBooksPanel";
import { useSeries } from "./useSeries";
import { common as commonStr, dashboard as dashStr } from "@/lib/strings";

const JSON_HEADERS = { "Content-Type": "application/json" };

async function readError(res: Response, fallback: string): Promise<string> {
    const body = (await res.json().catch(() => null)) as { error?: string } | null;
    return body?.error || fallback;
}

/** 系列管理：一覽所有系列、新增 / 改名 / 刪除，展開後可直接把書歸入或移出系列 */
export default function SeriesTab() {
    const { series, stats, loading, error, refetch } = useSeries();
    const [filter, setFilter] = useState("");
    const [newName, setNewName] = useState("");
    const [creating, setCreating] = useState(false);
    const [openIds, setOpenIds] = useState<Set<string>>(new Set());
    /** 正在改名的系列；null 代表視窗關閉 */
    const [renaming, setRenaming] = useState<{ id: string; name: string } | null>(null);
    const [renameValue, setRenameValue] = useState("");
    const [renameError, setRenameError] = useState("");
    const [renameSaving, setRenameSaving] = useState(false);
    /** 正在確認刪除的系列；null 代表視窗關閉 */
    const [deleting, setDeleting] = useState<{ id: string; name: string; count: number } | null>(null);
    const [deleteError, setDeleteError] = useState("");
    const [deleteSaving, setDeleteSaving] = useState(false);
    const [createError, setCreateError] = useState("");

    const keyword = filter.trim().toLowerCase();
    const visible = keyword ? series.filter((s) => s.name.toLowerCase().includes(keyword)) : series;

    const handleCreate = async () => {
        if (!newName.trim() || creating) return;
        setCreating(true);
        setCreateError("");
        try {
            const res = await fetch("/api/series", { method: "POST", headers: JSON_HEADERS, body: JSON.stringify({ name: newName }) });
            if (!res.ok) {
                setCreateError(await readError(res, dashStr.books.seriesSaveFailed));
                return;
            }
            const created = (await res.json()) as { id: string };
            setNewName("");
            await refetch();
            setOpenIds((prev) => new Set(prev).add(created.id));
        } catch {
            setCreateError(dashStr.books.seriesSaveFailed);
        } finally {
            setCreating(false);
        }
    };

    const openRename = (id: string, name: string) => {
        setRenaming({ id, name });
        setRenameValue(name);
        setRenameError("");
    };

    const closeRename = () => {
        if (!renameSaving) setRenaming(null);
    };

    const handleRename = async () => {
        const name = renameValue.trim();
        if (!renaming || !name || renameSaving) return;
        if (name === renaming.name) {
            setRenaming(null);
            return;
        }
        setRenameSaving(true);
        setRenameError("");
        try {
            const res = await fetch(`/api/series/${renaming.id}`, { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify({ name }) });
            if (!res.ok) {
                setRenameError(await readError(res, dashStr.books.seriesSaveFailed));
                return;
            }
            setRenaming(null);
            await refetch();
        } catch {
            setRenameError(dashStr.books.seriesSaveFailed);
        } finally {
            setRenameSaving(false);
        }
    };

    const openDelete = (id: string, name: string, count: number) => {
        setDeleting({ id, name, count });
        setDeleteError("");
    };

    const handleDelete = async () => {
        if (!deleting || deleteSaving) return;
        setDeleteSaving(true);
        setDeleteError("");
        try {
            const res = await fetch(`/api/series/${deleting.id}`, { method: "DELETE" });
            if (!res.ok) {
                setDeleteError(await readError(res, dashStr.books.seriesDeleteFailed));
                return;
            }
            const { id } = deleting;
            setDeleting(null);
            setOpenIds((prev) => {
                const next = new Set(prev);
                next.delete(id);
                return next;
            });
            await refetch();
        } catch {
            setDeleteError(dashStr.books.seriesDeleteFailed);
        } finally {
            setDeleteSaving(false);
        }
    };

    return (
        <div className="space-y-6">
            {stats && (
                <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                    {[
                        { label: dashStr.books.seriesStatSeries, value: String(stats.seriesCount) },
                        { label: dashStr.books.seriesStatGrouped, value: String(stats.groupedBooks) },
                        { label: dashStr.books.seriesStatUngrouped, value: String(stats.ungroupedBooks) },
                        { label: dashStr.books.seriesStatEmpty, value: String(stats.emptySeries) },
                        { label: dashStr.books.seriesStatLargest, value: stats.largest ? `${stats.largest.name}（${dashStr.books.seriesBookCount(stats.largest.bookCount)}）` : "—" },
                    ].map((item) => (
                        <div key={item.label} className="min-w-0 rounded-2xl border border-brand-border bg-white p-4 shadow-sm">
                            <dt className="text-xs text-brand-soft">{item.label}</dt>
                            <dd className="mt-1 break-words text-lg font-bold text-brand-text">{item.value}</dd>
                        </div>
                    ))}
                </dl>
            )}

            <form
                className="flex flex-col gap-3 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm sm:flex-row sm:items-end"
                onSubmit={(e) => {
                    e.preventDefault();
                    void handleCreate();
                }}
            >
                <TextInput
                    label={dashStr.books.seriesCreateLabel}
                    placeholder={dashStr.books.seriesCreatePlaceholder}
                    value={newName}
                    onChange={(e) => setNewName(e.currentTarget.value)}
                    maxLength={100}
                    error={createError || undefined}
                    className="flex-1"
                />
                <Button type="submit" variant="primary" size="md" className="shadow-none!" loading={creating} disabled={!newName.trim()}>
                    {dashStr.books.seriesCreateButton}
                </Button>
            </form>

            <div className="space-y-4 rounded-2xl border border-pink-100 bg-white p-5 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 className="mb-1 text-lg font-bold text-brand-text">{dashStr.books.seriesListTitle}</h2>
                        <p className="text-sm text-brand-muted">{dashStr.books.seriesListHint}</p>
                    </div>
                    <TextInput
                        placeholder={dashStr.books.seriesSearchPlaceholder}
                        leftSection={<IconSearch size={18} className="text-pink-300" />}
                        value={filter}
                        onChange={(e) => setFilter(e.currentTarget.value)}
                        className="w-full sm:max-w-xs"
                    />
                </div>

                {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}

                {loading && series.length === 0 ? (
                    <div className="flex h-30 items-center justify-center">
                        <Loader color="pink" />
                    </div>
                ) : visible.length === 0 ? (
                    <EmptyState message={dashStr.books.noSeries} />
                ) : (
                    <ul className="space-y-3">
                        {visible.map((item) => {
                            const open = openIds.has(item.id);
                            return (
                                <li key={item.id} className="rounded-2xl border border-brand-border bg-white shadow-none">
                                    <div className="flex items-center gap-2 px-4 py-3">
                                        <button
                                            type="button"
                                            aria-expanded={open}
                                            onClick={() =>
                                                setOpenIds((prev) => {
                                                    const next = new Set(prev);
                                                    if (!next.delete(item.id)) next.add(item.id);
                                                    return next;
                                                })
                                            }
                                            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                                        >
                                            <IconChevronDown size={16} className={`shrink-0 text-pink-400 transition-transform ${open ? "" : "-rotate-90"}`} />
                                            <span className="min-w-0 break-words font-semibold text-brand-text">{item.name}</span>
                                            <Chip tone={item.bookCount > 0 ? "pink" : "neutral"}>{dashStr.books.seriesBookCount(item.bookCount)}</Chip>
                                        </button>
                                        <IconButton label={dashStr.books.seriesRename} className="shadow-none!" onClick={() => openRename(item.id, item.name)}>
                                            <IconEdit size={14} />
                                        </IconButton>
                                        <IconButton label={dashStr.books.seriesDelete} tone="danger" className="shadow-none!" onClick={() => openDelete(item.id, item.name, item.bookCount)}>
                                            <IconTrash size={14} />
                                        </IconButton>
                                    </div>
                                    {open && <SeriesBooksPanel seriesId={item.id} onChanged={() => void refetch()} />}
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>

            <ConfirmModal
                opened={deleting !== null}
                title={dashStr.books.seriesDelete}
                message={deleting ? dashStr.books.seriesDeleteConfirm(deleting.name, deleting.count) : ""}
                confirmLabel={commonStr.delete}
                danger
                loading={deleteSaving}
                error={deleteError}
                onConfirm={() => void handleDelete()}
                onClose={() => setDeleting(null)}
            />

            <Modal opened={renaming !== null} onClose={closeRename} title={dashStr.books.seriesRename} centered classNames={{ title: "font-bold! text-brand-text!" }}>
                <form
                    className="flex flex-col gap-4"
                    onSubmit={(e) => {
                        e.preventDefault();
                        void handleRename();
                    }}
                >
                    <TextInput
                        label={dashStr.books.seriesRenamePrompt}
                        value={renameValue}
                        onChange={(e) => setRenameValue(e.currentTarget.value)}
                        error={renameError || undefined}
                        maxLength={100}
                        data-autofocus
                    />
                    <div className="flex justify-end gap-2">
                        <Button className="shadow-none!" onClick={closeRename} disabled={renameSaving}>
                            {commonStr.cancel}
                        </Button>
                        <Button type="submit" variant="primary" className="shadow-none!" loading={renameSaving} disabled={!renameValue.trim()}>
                            {commonStr.save}
                        </Button>
                    </div>
                </form>
            </Modal>
        </div>
    );
}
