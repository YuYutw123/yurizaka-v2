"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader, Select } from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { IconX } from "@tabler/icons-react";
import IconButton from "@/components/ui/IconButton";
import { dashboard as dashStr } from "@/lib/strings";
import type { SeriesBook } from "@/lib/repositories/seriesRepository";

type SearchBook = { id: string; title: string | null; author: string | null; isbn: string | null; series_name: string | null };

type SeriesBooksPanelProps = {
    seriesId: string;
    /** 歸類或移出後通知外層更新系列的書籍數量 */
    onChanged: () => void;
};

/** 系列內的書：可移出，也可以搜尋書籍直接加入（書若已屬於別的系列會一併顯示目前的系列） */
export default function SeriesBooksPanel({ seriesId, onChanged }: SeriesBooksPanelProps) {
    const [books, setBooks] = useState<SeriesBook[]>([]);
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState<string | null>(null);
    const [adding, setAdding] = useState(false);
    const [error, setError] = useState("");

    const [query, setQuery] = useState("");
    const [debouncedQuery] = useDebouncedValue(query, 300);
    const [options, setOptions] = useState<SearchBook[]>([]);
    const [searching, setSearching] = useState(false);

    const loadBooks = useCallback(async () => {
        try {
            const res = await fetch(`/api/series/${seriesId}/books`);
            const json = (await res.json()) as { books?: SeriesBook[] };
            if (res.ok) setBooks(json.books ?? []);
        } catch {
            setError(dashStr.books.seriesLoadFailed);
        } finally {
            setLoading(false);
        }
    }, [seriesId]);

    useEffect(() => {
        void loadBooks();
    }, [loadBooks]);

    useEffect(() => {
        const term = debouncedQuery.trim();
        if (!term) {
            setOptions([]);
            return;
        }
        let cancelled = false;
        setSearching(true);
        fetch(`/api/books?${new URLSearchParams({ search: term, limit: "20", sort: "title-asc" })}`)
            .then((res) => (res.ok ? res.json() : { books: [] }))
            .then((json: { books?: SearchBook[] }) => {
                if (!cancelled) setOptions(json.books ?? []);
            })
            .catch(() => {
                if (!cancelled) setOptions([]);
            })
            .finally(() => {
                if (!cancelled) setSearching(false);
            });
        return () => {
            cancelled = true;
        };
    }, [debouncedQuery]);

    const change = async (action: "add" | "remove", bookId: string): Promise<void> => {
        setError("");
        try {
            const res = await fetch(`/api/series/${seriesId}/books`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ action, bookIds: [bookId] }),
            });
            if (!res.ok) throw new Error();
            await loadBooks();
            onChanged();
        } catch {
            setError(dashStr.books.seriesBooksFailed);
        }
    };

    const handleAdd = async (bookId: string | null) => {
        if (!bookId) return;
        setAdding(true);
        await change("add", bookId);
        setQuery("");
        setOptions([]);
        setAdding(false);
    };

    const handleRemove = async (bookId: string) => {
        setBusyId(bookId);
        await change("remove", bookId);
        setBusyId(null);
    };

    const memberIds = new Set(books.map((b) => b.id));
    const selectData = options
        .filter((b) => !memberIds.has(b.id))
        .map((b) => ({
            value: b.id,
            label: `${b.title || dashStr.books.unknownTitle}${b.series_name ? `（${dashStr.books.seriesBookCurrent(b.series_name)}）` : ""}`,
        }));

    return (
        <div className="space-y-3 border-t border-brand-line px-4 py-4">
            <Select
                label={dashStr.books.seriesAddBookLabel}
                placeholder={dashStr.books.seriesAddBookPlaceholder}
                searchable
                clearable
                data={selectData}
                value={null}
                searchValue={query}
                onSearchChange={setQuery}
                onChange={(value) => void handleAdd(value)}
                // 搜尋由伺服器完成，不再用 Mantine 內建的比對過濾
                filter={({ options: all }) => all}
                nothingFoundMessage={searching ? <Loader size="xs" color="pink" /> : query.trim() ? dashStr.books.seriesAddBookNothing : null}
                rightSection={adding || searching ? <Loader size="xs" color="pink" /> : undefined}
                disabled={adding}
            />

            {error && (
                <p role="alert" className="text-sm text-rose-600">
                    {error}
                </p>
            )}

            {loading ? (
                <div className="flex h-16 items-center justify-center">
                    <Loader size="sm" color="pink" />
                </div>
            ) : books.length === 0 ? (
                <p className="text-sm text-brand-soft">{dashStr.books.seriesNoBooks}</p>
            ) : (
                <ul className="divide-y divide-brand-line rounded-xl border border-brand-border">
                    {books.map((book) => (
                        <li key={book.id} className="flex items-center justify-between gap-3 px-3 py-2">
                            <div className="min-w-0">
                                <Link
                                    href={`/dashboard/books/${book.id}`}
                                    className="line-clamp-1 break-words text-sm font-semibold text-brand-text hover:text-pink-600"
                                >
                                    {book.title || dashStr.books.unknownTitle}
                                </Link>
                                {book.series_comment && <p className="truncate text-xs text-brand-soft">{book.series_comment}</p>}
                            </div>
                            <IconButton label={dashStr.books.seriesRemoveBook} tone="danger" size="sm" className="shadow-none!" loading={busyId === book.id} onClick={() => void handleRemove(book.id)}>
                                <IconX size={14} />
                            </IconButton>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
