"use client";

import { Pagination } from "@mantine/core";

type TablePagerProps = {
    totalPages: number;
    page: number;
    onChange: (page: number) => void;
};

export default function TablePager({ totalPages, page, onChange }: TablePagerProps) {
    if (totalPages <= 1) return null;
    return (
        <div className="mt-4 flex justify-end">
            <Pagination total={totalPages} value={page} onChange={onChange} color="pink" />
        </div>
    );
}
