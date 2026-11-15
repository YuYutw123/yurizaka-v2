"use client";

import { useEffect, useState, useRef } from "react";
import { Center, Loader } from "@mantine/core";
import Paginator from "@/components/ui/Paginator";
import { useUrlPagination } from "@/hooks/useUrlPagination";
import { useSearchParams } from "next/navigation";
import TypeTabs from "./TypeTabs";
import WorklistBooks from "./WorklistBooks";
import WorklistToolbar from "./WorklistToolbar";
import type { BookRecord, SortOption, TypeCount } from "@/types/book";
import { worklist as wlStr } from "@/lib/strings";
import PageHero from "@/components/ui/PageHero";
import EmptyState from "@/components/ui/EmptyState";
import { loadSessionState, saveSessionState } from "@/lib/sessionState";
import "./worklist.css";

type WorklistSearchState = {
    searchQuery: string;
    sortOption: SortOption;
    viewMode: "grid" | "list";
    page: number;
};

const BOOKS_PER_PAGE_OPTIONS = [12, 24, 48];

export default function WorklistPage() {
    const [types, setTypes] = useState<TypeCount[]>([]);
    const [typesLoading, setTypesLoading] = useState(true);
    const [selected, setSelected] = useState<string | null>(null);
    const [books, setBooks] = useState<BookRecord[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
    const [sortOption, setSortOption] = useState<SortOption>("publish-date-desc");
    const [totalBooks, setTotalBooks] = useState(0);
    const [booksLoading, setBooksLoading] = useState(false);
    const tabButtonsRef = useRef<Array<HTMLButtonElement | null>>([]);
    // 頁碼同步到網址（?page=，讀取時已驗證為合法整數）；每頁筆數不放進網址，記在 sessionStorage
    const { page, pageSize: booksPerPage, setPage, setPageSize: setBooksPerPage } = useUrlPagination({
        pageSizeOptions: BOOKS_PER_PAGE_OPTIONS,
        sizeStorageKey: "worklist_page_size",
    });
    const searchParamsForRestore = useSearchParams();

    const COUNTS_CACHE_KEY = "worklist_type_counts";
    const SEARCH_STATE_KEY = "worklist_search_state";
    // 上一次的篩選條件；用來判斷條件真的改變時才把頁碼重設為 1
    const filterKeyRef = useRef<string | null>(null);

    // 還原上次的搜尋條件（從「我的收藏」等頁面回到搜尋列表時使用）
    useEffect(() => {
        const saved = loadSessionState<WorklistSearchState>(SEARCH_STATE_KEY);
        if (!saved) return;
        if (typeof saved.searchQuery === "string") {
            setSearchQuery(saved.searchQuery);
            setDebouncedSearchQuery(saved.searchQuery);
        }
        if (saved.sortOption) setSortOption(saved.sortOption);
        if (saved.viewMode === "grid" || saved.viewMode === "list") setViewMode(saved.viewMode);
        // 網址沒有指定頁碼時（例如從「回到書籍頁面」進來），還原上次的頁碼；每頁筆數由 useUrlPagination 從 sessionStorage 還原
        if (!searchParamsForRestore.has("page") && typeof saved.page === "number" && saved.page > 1) {
            setPage(saved.page);
        }
        // 只在進入頁面時還原一次
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        saveSessionState<WorklistSearchState>(SEARCH_STATE_KEY, { searchQuery, sortOption, viewMode, page });
    }, [searchQuery, sortOption, viewMode, page]);

    // Load saved type on mount
    useEffect(() => {
        try {
            const saved = localStorage.getItem("worklist_selected_type");
            if (saved) {
                setSelected(saved);
            }
        } catch (e) {
            console.error("Failed to read from localStorage:", e);
        }
    }, []);

    // Phase 1: Fetch type list (fast, no counts)
    // Phase 2: Fetch counts from sessionStorage cache or API
    useEffect(() => {
        setTypesLoading(true);

        void fetch("/api/books/types")
            .then((r) => r.json())
            .then((data) => {
                const rawTypes: TypeCount[] = data?.types && Array.isArray(data.types) ? data.types : [];

                // Try to restore counts from sessionStorage immediately
                try {
                    const cached = sessionStorage.getItem(COUNTS_CACHE_KEY);
                    if (cached) {
                        const counts: Record<string, number> = JSON.parse(cached);
                        setTypes(rawTypes.map((t) => ({ ...t, count: counts[t.id ?? ""] ?? t.count })));
                    } else {
                        setTypes(rawTypes);
                    }
                } catch {
                    setTypes(rawTypes);
                }
            })
            .catch(() => setTypes([]))
            .finally(() => setTypesLoading(false));

        // Phase 2: fetch counts (may be slow first call, then server-cached)
        void fetch("/api/books/types/counts")
            .then((r) => r.json())
            .then((data) => {
                const counts: Record<string, number> = data?.counts ?? {};
                // Merge counts into types state
                setTypes((prev) =>
                    prev.map((t) => ({
                        ...t,
                        count: counts[t.id ?? ""] ?? t.count,
                    }))
                );
                // Persist to sessionStorage for instant load next time
                try {
                    sessionStorage.setItem(COUNTS_CACHE_KEY, JSON.stringify(counts));
                } catch {
                    // sessionStorage not available (e.g. private mode full)
                }
            })
            .catch(() => {
                // counts 載入失敗不影響主功能，保持 0 即可
            });
    }, []);

    // Set default type or validate saved type
    useEffect(() => {
        if (types.length === 0) return;

        if (selected) {
            const exists = types.some((t) => t.type === selected);
            if (!exists) {
                setSelected(types[0].type);
            }
            return;
        }

        setSelected(types[0].type);
    }, [selected, types]);

    // Persist selected type when it changes
    useEffect(() => {
        if (selected) {
            try {
                localStorage.setItem("worklist_selected_type", selected);
            } catch (e) {
                console.error("Failed to write to localStorage:", e);
            }
        }
    }, [selected]);

    // Search input debouncing
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearchQuery(searchQuery);
        }, 400);
        return () => clearTimeout(timer);
    }, [searchQuery]);

    // Reset page to 1 on filters or sorting changes（首次套用 / 還原條件時不重設）
    useEffect(() => {
        if (!selected) return;
        const key = `${selected}|${debouncedSearchQuery}|${sortOption}`;
        if (filterKeyRef.current !== null && filterKeyRef.current !== key) setPage(1);
        filterKeyRef.current = key;
    }, [selected, debouncedSearchQuery, sortOption, setPage]);

    // Scroll to top when page changes
    useEffect(() => {
        try {
            window.scrollTo({ top: 0, behavior: "smooth" });
        } catch (e) {
            console.error("Scroll to top failed:", e);
        }
    }, [page]);

    // Fetch books with all search, sort, and pagination parameters
    useEffect(() => {
        if (!selected) return;
        setBooksLoading(true);

        const params = new URLSearchParams();
        params.set("type", selected);
        if (debouncedSearchQuery.trim()) {
            params.set("search", debouncedSearchQuery.trim());
        }
        params.set("sort", sortOption);
        params.set("page", String(page));
        params.set("limit", String(booksPerPage));

        // 條件改變時取消舊請求，避免較慢的舊結果覆蓋新結果
        const controller = new AbortController();
        void fetch(`/api/books?${params.toString()}`, { signal: controller.signal })
            .then((r) => r.json())
            .then((data) => {
                if (data && Array.isArray(data.books)) {
                    const total = Number(data.total) || 0;
                    // 頁碼超過範圍（例如網址 ?page=999）：直接跳到最後一頁
                    if (data.books.length === 0 && total > 0 && page > 1) {
                        setPage(Math.ceil(total / booksPerPage));
                        return;
                    }
                    setBooks(data.books);
                    setTotalBooks(total);
                } else {
                    setBooks([]);
                    setTotalBooks(0);
                }
            })
            .catch(() => {
                if (controller.signal.aborted) return;
                setBooks([]);
                setTotalBooks(0);
            })
            .finally(() => {
                if (!controller.signal.aborted) setBooksLoading(false);
            });
        return () => controller.abort();
    }, [selected, debouncedSearchQuery, sortOption, page, booksPerPage, setPage]);

    function scrollButtonIntoView(index: number) {
        const btn = tabButtonsRef.current[index];
        btn?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
        btn?.focus();
    }

    function onSelectType(t: string, i: number) {
        setSelected(t);
        scrollButtonIntoView(i);
    }

    function onKeyDown(e: React.KeyboardEvent, i: number) {
        if (!types || types.length === 0) return;
        const last = types.length - 1;
        switch (e.key) {
            case "ArrowRight": {
                e.preventDefault();
                const next = i === last ? 0 : i + 1;
                scrollButtonIntoView(next);
                break;
            }
            case "ArrowLeft": {
                e.preventDefault();
                const prev = i === 0 ? last : i - 1;
                scrollButtonIntoView(prev);
                break;
            }
            case "Home": {
                e.preventDefault();
                scrollButtonIntoView(0);
                break;
            }
            case "End": {
                e.preventDefault();
                scrollButtonIntoView(last);
                break;
            }
            case "Enter":
            case " ": {
                e.preventDefault();
                const t = types[i]?.type;
                if (!t) return;
                setSelected(t);
                break;
            }
        }
    }

    const activeTypeObj = types.find((t) => t.type === selected);
    const activeColumns = activeTypeObj?.columns || null;

    return (
        <div className="min-h-screen bg-gradient-to-b from-brand-bg to-white">
            {/* ── Hero */}
            <PageHero title={wlStr.pageTitle} description={wlStr.pageDesc} />

            <div className="mx-auto max-w-5xl px-4 sm:px-8 py-4 mb-24">
                {typesLoading ? (
                    <Center className="rounded-3xl px-6 py-10 text-[#1e1220]">
                        <Loader size="lg" color="rgba(255, 171, 227, 1)" />
                    </Center>
                ) : (
                    <>
                        <TypeTabs
                            types={types}
                            selected={selected}
                            onSelectType={onSelectType}
                            onKeyDown={onKeyDown}
                            tabButtonsRef={tabButtonsRef}
                        />

                        <section role="region" aria-labelledby="scrollTitle" className="mt-6" id="scrollPanel" aria-live="polite">
                            <WorklistToolbar
                                searchQuery={searchQuery}
                                setSearchQuery={setSearchQuery}
                                viewMode={viewMode}
                                setViewMode={setViewMode}
                            />

                            {selected ? (
                                books.length > 0 || booksLoading ? (
                                    <>
                                        <WorklistBooks
                                            books={books}
                                            viewMode={viewMode}
                                            sortOption={sortOption as import("@/types/book").SortOption}
                                            onSort={(col) => setSortOption(col as import("@/types/book").SortOption)}
                                            isLoading={booksLoading}
                                            columns={activeColumns}
                                        />
                                        <Paginator
                                            page={page}
                                            total={totalBooks}
                                            pageSize={booksPerPage}
                                            onPageChange={setPage}
                                            onPageSizeChange={setBooksPerPage}
                                            pageSizeOptions={BOOKS_PER_PAGE_OPTIONS}
                                            disabled={booksLoading}
                                            className="mt-8"
                                        />
                                    </>
                                ) : (
                                    <EmptyState message={searchQuery.trim() ? wlStr.noResults : wlStr.emptyCategory} className="mt-4" />
                                )
                            ) : (
                                <EmptyState message={wlStr.selectPrompt} className="mt-4" />
                            )}
                        </section>
                    </>
                )}
            </div>
        </div>
    );
}
