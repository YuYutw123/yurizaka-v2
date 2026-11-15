"use client";

import { loadSessionState, saveSessionState } from "@/lib/sessionState";
import { parsePage, parsePageSize } from "@/lib/pagination";
import Paginator from "@/components/ui/Paginator";
import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Group, Loader, Select, TextInput } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconSearch } from "@tabler/icons-react";
import BookTable from "./BookTable";
import type { TypeItem } from "./types";
import type { BookRecord } from "@/types/book";
import { dashboard as dashStr } from "@/lib/strings";

const BOOK_PAGE_SIZE_OPTIONS = [20, 50, 100];
const LIMIT_STORAGE_KEY = "dashboard_books_page_size";

const SORT_TO_API: Record<string, string> = {
    dateDesc: "publish-date-desc",
    dateAsc: "publish-date-asc",
    titleAsc: "title-asc",
    titleDesc: "title-desc",
};

type BooksTabProps = {
    types: TypeItem[];
};

/** 書籍列表分頁：搜尋 / 篩選 / 排序 / 分頁皆同步到 URL query。 */
export default function BooksTab({ types }: BooksTabProps) {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    // 網址參數一律驗證成合法整數，避免被竄改成任意字串或超大數量
    const page = parsePage(searchParams.get("page"));
    // 每頁筆數不放進網址，記在 sessionStorage
    const [limit, setLimit] = useState(BOOK_PAGE_SIZE_OPTIONS[0]);
    useEffect(() => {
        const saved = loadSessionState<{ size: number }>(LIMIT_STORAGE_KEY)?.size;
        if (saved !== undefined) setLimit(parsePageSize(String(saved), BOOK_PAGE_SIZE_OPTIONS));
    }, []);
    const search = searchParams.get("search") || "";
    const sort = searchParams.get("sort") || "dateDesc";
    const selectedType = searchParams.get("type") || "";

    const [books, setBooks] = useState<BookRecord[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);

    const [localSearch, setLocalSearch] = useState(search);
    const [debouncedSearch] = useDebouncedValue(localSearch, 400);

    const updateQueryParams = useCallback(
        (updates: Record<string, string | number | null>) => {
            const params = new URLSearchParams(searchParams.toString());
            Object.entries(updates).forEach(([key, val]) => {
                if (val === null || val === "") params.delete(key);
                else params.set(key, String(val));
            });
            router.replace(`${pathname}?${params.toString()}`);
        },
        [pathname, router, searchParams],
    );

    useEffect(() => {
        if (debouncedSearch !== search) updateQueryParams({ search: debouncedSearch, page: 1 });
    }, [debouncedSearch, search, updateQueryParams]);

    const fetchBooks = useCallback(async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams({
                page: String(page),
                limit: String(limit),
                sort: SORT_TO_API[sort] ?? SORT_TO_API.dateDesc,
                ...(search ? { search } : {}),
                ...(selectedType ? { type: selectedType } : {}),
            });
            const res = await fetch(`/api/books?${params.toString()}`);
            const json = await res.json();
            if (res.ok) {
                setBooks(json.books || []);
                setTotal(json.total || 0);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, [page, limit, search, sort, selectedType]);

    useEffect(() => {
        void fetchBooks();
    }, [fetchBooks]);

    const handleDelete = async (book: BookRecord) => {
        if (!confirm(dashStr.books.deleteConfirm(book.title || dashStr.books.unknownTitle))) return;
        try {
            const res = await fetch(`/api/books/${book.id}`, { method: "DELETE" });
            if (res.ok) {
                void fetchBooks();
            } else {
                const err = await res.json();
                alert((err as { error?: string }).error || dashStr.books.deleteFailed);
            }
        } catch {
            alert(dashStr.books.deleteFailed);
        }
    };

    return (
        <div className="rounded-2xl border border-pink-100 bg-white p-4 sm:p-6 shadow-sm">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
                <TextInput
                    placeholder={dashStr.books.searchPlaceholder}
                    leftSection={<IconSearch size={20} className="text-pink-300" />}
                    value={localSearch}
                    onChange={(e) => setLocalSearch(e.currentTarget.value)}
                    className="w-full sm:max-w-md"
                    radius="md"
                />
                <Group gap="sm">
                    <Select
                        placeholder={dashStr.books.filterTypePlaceholder}
                        value={selectedType === "" ? null : selectedType}
                        onChange={(val) => updateQueryParams({ type: val || "", page: 1 })}
                        data={[{ value: "", label: dashStr.books.filterTypeAll }, ...types.map((t) => ({ value: t.name, label: t.name }))]}
                        className="w-32 sm:w-40"
                    />
                    <Select
                        placeholder={dashStr.books.sortLabel}
                        value={sort}
                        onChange={(val) => updateQueryParams({ sort: val, page: 1 })}
                        data={Object.keys(SORT_TO_API).map((value) => ({
                            value,
                            label: dashStr.books.sortOptions[value as keyof typeof dashStr.books.sortOptions],
                        }))}
                        className="w-40"
                    />
                </Group>
            </div>

            <div className="relative overflow-x-auto">
                {loading && books.length === 0 ? (
                    <div className="flex h-40 items-center justify-center">
                        <Loader color="pink" />
                    </div>
                ) : books.length === 0 ? (
                    <div className="flex h-40 items-center justify-center text-sm text-brand-soft">{dashStr.books.noBooks}</div>
                ) : (
                    <BookTable books={books} loading={loading} onDelete={handleDelete} />
                )}
            </div>

            <Paginator
                page={page}
                total={total}
                pageSize={limit}
                onPageChange={(p) => updateQueryParams({ page: p })}
                onPageSizeChange={(size) => {
                    const next = parsePageSize(String(size), BOOK_PAGE_SIZE_OPTIONS);
                    setLimit(next);
                    saveSessionState(LIMIT_STORAGE_KEY, { size: next });
                    updateQueryParams({ page: 1, limit: null });
                }}
                pageSizeOptions={BOOK_PAGE_SIZE_OPTIONS}
                disabled={loading}
            />
        </div>
    );
}
