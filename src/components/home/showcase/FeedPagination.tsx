"use client";

import { Pagination, Select } from "@mantine/core";
import { homeFeed } from "@/lib/strings";

export const PAGE_SIZE_OPTIONS = ["4", "8", "10", "20"];

type FeedPaginationProps = {
    page: number;
    pageSize: number;
    total: number;
    disabled?: boolean;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
};

export default function FeedPagination({ page, pageSize, total, disabled, onPageChange, onPageSizeChange }: FeedPaginationProps) {
    const totalPages = Math.max(1, Math.ceil(total / pageSize));

    return (
        <div className="mt-6 flex flex-col items-center gap-4 px-3 py-2 sm:flex-row sm:justify-between">
            <div className="flex w-full justify-center sm:hidden">
                <Pagination value={page} onChange={onPageChange} total={totalPages} size="md" siblings={0} color="pink" disabled={disabled} />
            </div>
            <div className="hidden justify-start sm:flex">
                <Pagination value={page} onChange={onPageChange} total={totalPages} size="sm" siblings={1} color="pink" disabled={disabled} />
            </div>

            <div className="flex w-full items-center justify-center gap-2 text-sm text-brand-muted sm:w-auto">
                <span>{homeFeed.paginationPerPage}</span>
                <Select
                    value={String(pageSize)}
                    onChange={(v) => v && onPageSizeChange(Number(v))}
                    data={PAGE_SIZE_OPTIONS}
                    size="xs"
                    w={64}
                    allowDeselect={false}
                    disabled={disabled}
                />
                <span>{homeFeed.paginationSuffix}</span>
            </div>
        </div>
    );
}
