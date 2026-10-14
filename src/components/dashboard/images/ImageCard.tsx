"use client";

import Link from "next/link";
import { ActionIcon, Badge, Checkbox, Tooltip } from "@mantine/core";
import { IconCopy, IconExternalLink, IconFolder, IconTrash } from "@tabler/icons-react";
import { liveUsages } from "./liveUsages";
import type { ImageUsage, StorageImage } from "@/types/storage-image";
import { dashboard as dashStr } from "@/lib/strings";
import { formatBytes, formatDate } from "@/lib/utils";

const imgStr = dashStr.images;
const MAX_INLINE_USAGES = 2;

type ImageCardProps = {
    image: StorageImage;
    selected: boolean;
    deleting: boolean;
    onSelectChange: (selected: boolean) => void;
    onDelete: () => void;
    onCopy: () => void;
};

function UsageLink({ usage }: { usage: ImageUsage }) {
    const label = imgStr.usageLabel(imgStr.usageType[usage.type], usage.title || imgStr.untitled);
    return (
        <Link
            href={usage.href}
            className={`block truncate text-[11px] ${usage.deleted ? "text-brand-soft line-through decoration-brand-soft/50" : "text-pink-700 hover:underline"}`}
            title={label}
        >
            {label}
            {usage.deleted && <span className="no-underline">{imgStr.deletedUsage}</span>}
        </Link>
    );
}

export default function ImageCard({ image, selected, deleting, onSelectChange, onDelete, onCopy }: ImageCardProps) {
    const live = liveUsages(image);
    const deletedRefs = image.usages.filter((u) => u.deleted);
    const shown = [...live, ...deletedRefs].slice(0, MAX_INLINE_USAGES);
    const hiddenCount = image.usages.length - shown.length;
    const owner = image.ownerArticle;

    return (
        <div
            className={`group relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition duration-200 hover:shadow-md ${
                selected ? "border-pink-400 ring-2 ring-pink-200" : "border-brand-border hover:border-pink-300"
            } ${deleting ? "pointer-events-none opacity-50" : ""}`}
        >
            <div className="relative aspect-square bg-[repeating-conic-gradient(#fdf2f8_0%_25%,#fff_0%_50%)] bg-[length:16px_16px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={image.name} loading="lazy" className="h-full w-full object-contain" />
                {selected && <div className="pointer-events-none absolute inset-0 bg-pink-500/15" />}
                {/* 左上角整塊都可點選，方便勾選 */}
                <label className="absolute left-0 top-0 flex cursor-pointer p-2.5" aria-label={image.name}>
                    <Checkbox
                        size="md"
                        radius="md"
                        color="pink"
                        checked={selected}
                        onChange={(e) => onSelectChange(e.currentTarget.checked)}
                        classNames={{ input: "cursor-pointer border-2 border-pink-400 bg-white shadow-md" }}
                    />
                </label>
                <div className="absolute right-2.5 top-2.5">
                    <Badge color={live.length > 0 ? "pink" : "gray"} variant="filled" size="md" className="shadow-sm">
                        {live.length > 0 ? imgStr.usedBy(live.length) : imgStr.unused}
                    </Badge>
                </div>
            </div>

            <div className="flex flex-1 flex-col gap-1.5 p-3">
                <p className="truncate text-xs font-semibold text-brand-text" title={image.path}>
                    {image.name}
                </p>
                <p className="flex items-center gap-1 truncate text-[11px] text-brand-soft" title={image.path}>
                    <IconFolder size={12} className="shrink-0" />
                    <span className="truncate">{image.path.slice(0, image.path.lastIndexOf("/") + 1) || "/"}</span>
                </p>
                <p className="text-[11px] text-brand-soft">
                    {formatBytes(image.size)}
                    {image.createdAt && ` ・ ${formatDate(image.createdAt)}`}
                </p>

                {owner && (
                    <p className="truncate text-[11px] text-brand-muted" title={owner.title}>
                        {owner.exists ? (
                            <Link href={`/dashboard/blog/${owner.id}`} className="hover:text-pink-600 hover:underline">
                                {imgStr.ownerArticle(owner.title || imgStr.untitled)}
                                {owner.deleted && imgStr.deletedUsage}
                            </Link>
                        ) : (
                            imgStr.ownerArticleMissing
                        )}
                    </p>
                )}

                {shown.length > 0 && (
                    <div className="space-y-0.5 rounded-lg bg-pink-50/50 px-2 py-1.5">
                        {shown.map((u) => (
                            <UsageLink key={`${u.type}-${u.id}`} usage={u} />
                        ))}
                        {hiddenCount > 0 && <p className="text-[11px] text-brand-soft">{imgStr.moreUsageCount(hiddenCount)}</p>}
                    </div>
                )}

                <div className="mt-auto flex items-center justify-end gap-1 pt-1">
                    <Tooltip label={imgStr.copyUrl} withArrow>
                        <ActionIcon variant="subtle" color="gray" size="sm" onClick={onCopy} aria-label={imgStr.copyUrl}>
                            <IconCopy size={16} />
                        </ActionIcon>
                    </Tooltip>
                    <Tooltip label={imgStr.openOriginal} withArrow>
                        <ActionIcon
                            component="a"
                            href={image.url}
                            target="_blank"
                            rel="noreferrer"
                            variant="subtle"
                            color="gray"
                            size="sm"
                            aria-label={imgStr.openOriginal}
                        >
                            <IconExternalLink size={16} />
                        </ActionIcon>
                    </Tooltip>
                    <Tooltip label={imgStr.delete} withArrow>
                        <ActionIcon variant="subtle" color="red" size="sm" onClick={onDelete} loading={deleting} aria-label={imgStr.delete}>
                            <IconTrash size={16} />
                        </ActionIcon>
                    </Tooltip>
                </div>
            </div>
        </div>
    );
}
