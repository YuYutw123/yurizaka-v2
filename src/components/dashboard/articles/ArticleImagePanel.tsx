"use client";

import { useEffect, useRef, useState } from "react";
import { ActionIcon, Badge, Button, Loader, Tooltip } from "@mantine/core";
import { IconClipboardCopy, IconPhotoStar, IconRefresh, IconRowInsertBottom, IconTrash, IconUpload } from "@tabler/icons-react";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import { useArticleImages, type ArticleImageItem } from "./useArticleImages";
import { uploadImage } from "@/lib/uploadImage";
import { dashboard as dashStr } from "@/lib/strings";
import { formatBytes } from "@/lib/utils";

const str = dashStr.articleImages;

type ArticleImagePanelProps = {
    articleId: string;
    markdown: string;
    thumbnail: string;
    /** 編輯器貼上上傳後遞增，通知面板重新讀取資料夾 */
    refreshSignal: number;
    onInsert: (snippet: string) => void;
    onSetThumbnail: (url: string) => void;
    /** 刪除檔案後，從內文與縮圖移除對該網址的引用 */
    onRemoveReferences: (url: string) => void;
};

const toMarkdown = (item: ArticleImageItem) => `![${item.name.replace(/\.[^.]+$/, "").replace(/\]/g, "\\]")}](${item.url})`;

export default function ArticleImagePanel(props: ArticleImagePanelProps) {
    const { articleId, markdown, thumbnail, refreshSignal } = props;
    const dialog = useCustomDialog();
    const { items, loading, error, refetch, removeFile } = useArticleImages(articleId, markdown, thumbnail);
    const [uploading, setUploading] = useState(false);
    const [deletingKey, setDeletingKey] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (refreshSignal > 0) void refetch();
    }, [refreshSignal, refetch]);

    const handleUpload = async (fileList: FileList | null) => {
        const files = Array.from(fileList ?? []).filter((f) => f.type.startsWith("image/"));
        if (files.length === 0) return;
        setUploading(true);
        try {
            for (const file of files) {
                await uploadImage(file, { scope: "articles", ownerId: articleId, fallbackError: dashStr.composer.imageUploadFailed });
            }
            await refetch();
        } catch (err) {
            await dialog.alert(err instanceof Error ? err.message : dashStr.composer.imageUploadFailed);
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    const handleDelete = async (item: ArticleImageItem) => {
        if (!item.path) return;
        const used = item.inContent || item.isThumbnail;
        if (!(await dialog.confirm(used ? str.confirmDeleteUsed : str.confirmDelete, str.confirmTitle))) return;

        setDeletingKey(item.key);
        try {
            await removeFile(item.path);
            if (used) props.onRemoveReferences(item.url);
        } catch {
            await dialog.alert(str.deleteFailed);
        } finally {
            setDeletingKey(null);
        }
    };

    const copyMarkdown = (item: ArticleImageItem) => {
        navigator.clipboard.writeText(toMarkdown(item)).then(() => dialog.alert(str.copied));
    };

    return (
        <section className="rounded-2xl border border-brand-border bg-white p-4 shadow-sm md:p-6">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h3 className="text-base font-semibold text-brand-text">
                        {str.title}
                        {items.length > 0 && <span className="ml-2 text-sm font-normal text-brand-soft">({items.length})</span>}
                    </h3>
                    <p className="mt-1 text-xs text-brand-muted">{str.desc}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                    <Button
                        variant="light"
                        color="pink"
                        size="xs"
                        leftSection={<IconRefresh size={16} />}
                        onClick={() => refetch()}
                        loading={loading}
                        disabled={uploading}
                    >
                        {str.refresh}
                    </Button>
                    <Button
                        color="pink"
                        size="xs"
                        leftSection={<IconUpload size={16} />}
                        onClick={() => fileInputRef.current?.click()}
                        loading={uploading}
                    >
                        {uploading ? str.uploading : str.upload}
                    </Button>
                    <input ref={fileInputRef} type="file" accept="image/*" multiple hidden onChange={(e) => handleUpload(e.target.files)} />
                </div>
            </div>

            {loading && items.length === 0 ? (
                <div className="flex h-32 items-center justify-center">
                    <Loader size="sm" color="pink" />
                </div>
            ) : items.length === 0 ? (
                <p className="rounded-lg border border-dashed border-brand-border px-4 py-8 text-center text-sm text-brand-soft">
                    {error ? str.loadFailed : str.empty}
                </p>
            ) : (
                <>
                    {error && <p className="mb-3 text-xs text-[#d63a7a]">{str.loadFailed}</p>}
                    <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
                        {items.map((item) => (
                            <ImageRow
                                key={item.key}
                                item={item}
                                deleting={deletingKey === item.key}
                                onInsert={() => props.onInsert(toMarkdown(item))}
                                onSetThumbnail={() => props.onSetThumbnail(item.url)}
                                onCopy={() => copyMarkdown(item)}
                                onDelete={() => handleDelete(item)}
                            />
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}

type ImageRowProps = {
    item: ArticleImageItem;
    deleting: boolean;
    onInsert: () => void;
    onSetThumbnail: () => void;
    onCopy: () => void;
    onDelete: () => void;
};

function ImageRow({ item, deleting, onInsert, onSetThumbnail, onCopy, onDelete }: ImageRowProps) {
    const used = item.inContent || item.isThumbnail;

    return (
        <li
            className={`flex gap-3 rounded-lg border p-2.5 transition duration-200 ${
                used ? "border-brand-border bg-white" : "border-dashed border-brand-border bg-pink-50/30"
            } ${deleting ? "pointer-events-none opacity-50" : "hover:border-pink-300 hover:shadow-sm"}`}
        >
            <a href={item.url} target="_blank" rel="noreferrer" className="h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-pink-100 bg-pink-50/50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.url} alt={item.name} loading="lazy" className="h-full w-full object-cover" />
            </a>

            <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="truncate text-xs font-semibold text-brand-text" title={item.path ?? item.url}>
                    {item.name}
                </p>
                <div className="flex flex-wrap gap-1">
                    {item.inContent && <Badge size="xs" color="pink" variant="light">{str.badges.content}</Badge>}
                    {item.isThumbnail && <Badge size="xs" color="grape" variant="light">{str.badges.thumbnail}</Badge>}
                    {!used && <Badge size="xs" color="gray" variant="light">{str.badges.unused}</Badge>}
                    {!item.path && <Badge size="xs" color="gray" variant="outline">{str.badges.external}</Badge>}
                    {item.path && !item.inFolder && <Badge size="xs" color="gray" variant="outline">{str.badges.legacy}</Badge>}
                </div>
                {item.size !== null && <p className="text-[11px] text-brand-soft">{formatBytes(item.size)}</p>}

                <div className="mt-auto flex items-center gap-0.5">
                    {!item.inContent && (
                        <Tooltip label={str.insert} withArrow>
                            <ActionIcon variant="subtle" color="pink" size="sm" onClick={onInsert} aria-label={str.insert}>
                                <IconRowInsertBottom size={16} />
                            </ActionIcon>
                        </Tooltip>
                    )}
                    {!item.isThumbnail && (
                        <Tooltip label={str.setThumbnail} withArrow>
                            <ActionIcon variant="subtle" color="pink" size="sm" onClick={onSetThumbnail} aria-label={str.setThumbnail}>
                                <IconPhotoStar size={16} />
                            </ActionIcon>
                        </Tooltip>
                    )}
                    <Tooltip label={str.copyMarkdown} withArrow>
                        <ActionIcon variant="subtle" color="gray" size="sm" onClick={onCopy} aria-label={str.copyMarkdown}>
                            <IconClipboardCopy size={16} />
                        </ActionIcon>
                    </Tooltip>
                    {item.path && (
                        <Tooltip label={str.delete} withArrow>
                            <ActionIcon
                                variant="subtle"
                                color="red"
                                size="sm"
                                onClick={onDelete}
                                loading={deleting}
                                aria-label={str.delete}
                                className="ml-auto"
                            >
                                <IconTrash size={16} />
                            </ActionIcon>
                        </Tooltip>
                    )}
                </div>
            </div>
        </li>
    );
}
