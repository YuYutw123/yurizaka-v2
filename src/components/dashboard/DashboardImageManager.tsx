"use client";

import { useUrlPagination } from "@/hooks/useUrlPagination";
import Paginator from "@/components/ui/Paginator";
import { useMemo, useState } from "react";
import { Button, Loader, SegmentedControl, Select, TextInput } from "@mantine/core";
import { IconRefresh, IconSearch, IconTrash } from "@tabler/icons-react";
import ImageCard from "./images/ImageCard";
import { useStorageImages } from "./images/useStorageImages";
import { liveUsages } from "./images/liveUsages";
import EmptyState from "@/components/ui/EmptyState";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import type { StorageImage } from "@/types/storage-image";
import { dashboard as dashStr } from "@/lib/strings";
import { formatBytes } from "@/lib/utils";
import { STORAGE_TOP_FOLDERS, topFolderOf } from "@/lib/storagePaths";

const imgStr = dashStr.images;
const PAGE_SIZE_OPTIONS = [20, 40, 80];
const MAX_USAGE_LINES = 8;

type UsageFilter = "all" | "used" | "unused";

/** 刪除前的確認文字；使用中的圖片會列出引用處 */
function buildConfirmMessage(targets: StorageImage[]): string {
    const usageLines = targets.flatMap((img) =>
        liveUsages(img).map((u) => `・${img.name} → ${imgStr.usageType[u.type]}「${u.title || imgStr.untitled}」`),
    );
    if (usageLines.length === 0) return imgStr.confirmDelete(targets.length);

    const shown = usageLines.slice(0, MAX_USAGE_LINES);
    if (usageLines.length > MAX_USAGE_LINES) shown.push(imgStr.moreUsages(usageLines.length - MAX_USAGE_LINES));
    return `${imgStr.confirmDelete(targets.length)}\n\n${imgStr.confirmInUse(shown.join("\n"))}`;
}

export default function DashboardImageManager() {
    const dialog = useCustomDialog();
    const { images, bucket, loading, error, refetch, removeImages } = useStorageImages();

    const [query, setQuery] = useState("");
    const [filter, setFilter] = useState<UsageFilter>("all");
    const [folder, setFolder] = useState<string>("");
    const { page, pageSize, setPage, setPageSize } = useUrlPagination({
        pageSizeOptions: PAGE_SIZE_OPTIONS,
        defaultPageSize: PAGE_SIZE_OPTIONS[1],
        sizeStorageKey: "dashboard_images_page_size",
    });
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [deletingPaths, setDeletingPaths] = useState<Set<string>>(new Set());

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        return images.filter((img) => {
            const used = liveUsages(img).length > 0;
            if (filter === "used" && !used) return false;
            if (filter === "unused" && used) return false;
            if (folder && topFolderOf(img.path) !== folder) return false;
            return !q || img.path.toLowerCase().includes(q) || img.usages.some((u) => u.title.toLowerCase().includes(q));
        });
    }, [images, query, filter, folder]);

    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const currentPage = Math.min(page, totalPages);
    const pageItems = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);
    const totalSize = images.reduce((sum, img) => sum + img.size, 0);

    const toggleSelected = (path: string, on: boolean) =>
        setSelected((prev) => {
            const next = new Set(prev);
            if (on) next.add(path);
            else next.delete(path);
            return next;
        });

    const deleteImages = async (targets: StorageImage[]) => {
        if (targets.length === 0) return;
        if (!(await dialog.confirm(buildConfirmMessage(targets), imgStr.confirmTitle))) return;

        const paths = targets.map((img) => img.path);
        setDeletingPaths(new Set(paths));
        try {
            const deleted = await removeImages(paths);
            setSelected((prev) => new Set([...prev].filter((p) => !deleted.includes(p))));
            await dialog.alert(imgStr.deleteSuccess(deleted.length));
        } catch {
            await dialog.alert(imgStr.deleteFailed);
        } finally {
            setDeletingPaths(new Set());
        }
    };

    const copyUrl = (url: string) => {
        navigator.clipboard.writeText(url).then(() => dialog.alert(imgStr.copied));
    };

    const selectedImages = images.filter((img) => selected.has(img.path));
    const busy = deletingPaths.size > 0;

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-brand-text">{imgStr.pageTitle}</h1>
                    <p className="mt-1 text-sm text-brand-soft">{imgStr.pageDesc(bucket || "…")}</p>
                </div>
                {!loading && !error && (
                    <span className="w-fit rounded-lg border border-pink-100 bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-700">
                        {imgStr.summary(images.length, formatBytes(totalSize))}
                    </span>
                )}
            </div>

            <div className="rounded-2xl border border-pink-100 bg-white p-4 shadow-sm sm:p-6">
                <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        <TextInput
                            placeholder={imgStr.searchPlaceholder}
                            leftSection={<IconSearch size={18} className="text-pink-300" />}
                            value={query}
                            onChange={(e) => {
                                setQuery(e.currentTarget.value);
                                setPage(1);
                            }}
                            radius="md"
                            className="w-full sm:w-72"
                        />
                        <Select
                            value={folder}
                            onChange={(v) => {
                                setFolder(v ?? "");
                                setPage(1);
                            }}
                            data={[
                                { value: "", label: imgStr.folderAll },
                                ...STORAGE_TOP_FOLDERS.map((f) => ({ value: f, label: imgStr.folders[f] })),
                            ]}
                            allowDeselect={false}
                            className="w-full sm:w-48"
                        />
                        <SegmentedControl
                            value={filter}
                            onChange={(v) => {
                                setFilter(v as UsageFilter);
                                setPage(1);
                            }}
                            data={[
                                { value: "all", label: imgStr.filter.all },
                                { value: "used", label: imgStr.filter.used },
                                { value: "unused", label: imgStr.filter.unused },
                            ]}
                            color="pink"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {selected.size > 0 ? (
                            <>
                                <span className="text-sm text-brand-muted">{imgStr.selectedCount(selected.size)}</span>
                                <Button variant="subtle" color="gray" size="xs" onClick={() => setSelected(new Set())} disabled={busy}>
                                    {imgStr.clearSelection}
                                </Button>
                                <Button
                                    color="red"
                                    size="xs"
                                    leftSection={<IconTrash size={16} />}
                                    onClick={() => deleteImages(selectedImages)}
                                    loading={busy}
                                >
                                    {imgStr.deleteSelected}
                                </Button>
                            </>
                        ) : (
                            <Button
                                variant="subtle"
                                color="pink"
                                size="xs"
                                onClick={() => setSelected(new Set(pageItems.map((img) => img.path)))}
                                disabled={pageItems.length === 0}
                            >
                                {imgStr.selectAllOnPage}
                            </Button>
                        )}
                        <Button
                            variant="light"
                            color="pink"
                            size="xs"
                            leftSection={<IconRefresh size={16} />}
                            onClick={() => refetch()}
                            loading={loading}
                            disabled={busy}
                        >
                            {imgStr.refresh}
                        </Button>
                    </div>
                </div>

                {loading && images.length === 0 ? (
                    <div className="flex h-60 items-center justify-center">
                        <Loader color="pink" />
                    </div>
                ) : error ? (
                    <p className="py-10 text-center text-sm text-[#d63a7a]">{imgStr.loadFailed}</p>
                ) : pageItems.length === 0 ? (
                    <EmptyState message={imgStr.empty} />
                ) : (
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {pageItems.map((img) => (
                            <ImageCard
                                key={img.path}
                                image={img}
                                selected={selected.has(img.path)}
                                deleting={deletingPaths.has(img.path)}
                                onSelectChange={(on) => toggleSelected(img.path, on)}
                                onDelete={() => deleteImages([img])}
                                onCopy={() => copyUrl(img.url)}
                            />
                        ))}
                    </div>
                )}

                <Paginator
                    page={currentPage}
                    total={filtered.length}
                    pageSize={pageSize}
                    onPageChange={setPage}
                    onPageSizeChange={setPageSize}
                    pageSizeOptions={PAGE_SIZE_OPTIONS}
                    disabled={busy}
                />
            </div>
        </div>
    );
}
