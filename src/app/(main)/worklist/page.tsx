"use client";

import { useEffect, useState, useRef } from "react";
import { Center, Loader, Pagination, Text } from "@mantine/core";
import TypeTabs from "./TypeTabs";
import WorklistBooks from "./WorklistBooks";
import WorklistToolbar from "./WorklistToolbar";
import type { BookRecord, SortOption, TypeCount } from "@/types/book";
import { worklist as wlStr } from "@/lib/strings";
import PageHero from "@/components/ui/PageHero";
import EmptyState from "@/components/ui/EmptyState";
import "./worklist.css";

export default function WorklistPage() {
    const [types, setTypes] = useState<TypeCount[]>([]);
    const [typesLoading, setTypesLoading] = useState(true);
    const [selected, setSelected] = useState<string | null>(null);
    const [books, setBooks] = useState<BookRecord[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
    const [viewMode, setViewMode] = useState<"grid" | "list">("list");
    const [sortOption, setSortOption] = useState<SortOption>("relevance");
    const [page, setPage] = useState(1);
    const [totalBooks, setTotalBooks] = useState(0);
    const [booksLoading, setBooksLoading] = useState(false);
    const tabButtonsRef = useRef<Array<HTMLButtonElement | null>>([]);
    const booksPerPage = 12;

    const COUNTS_CACHE_KEY = "worklist_type_counts";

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

    // Reset page to 1 on filters or sorting changes
    useEffect(() => {
        setPage(1);
    }, [selected, debouncedSearchQuery, sortOption]);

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

        void fetch(`/api/books?${params.toString()}`)
            .then((r) => r.json())
            .then((data) => {
                if (data && Array.isArray(data.books)) {
                    setBooks(data.books);
                    setTotalBooks(data.total ?? 0);
                } else {
                    setBooks([]);
                    setTotalBooks(0);
                }
            })
            .catch(() => {
                setBooks([]);
                setTotalBooks(0);
            })
            .finally(() => setBooksLoading(false));
    }, [selected, debouncedSearchQuery, sortOption, page]);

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

            <div className="mx-auto max-w-5xl px-4 sm:px-8 py-10">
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
                                         {totalBooks > 0 && !booksLoading && (
                                             <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-8 px-2">
                                                 <Text size="sm" c="#6b5462" className="font-medium order-2 sm:order-1">
                                                     {wlStr.pageInfo(((page - 1) * booksPerPage) + 1, Math.min(page * booksPerPage, totalBooks), totalBooks)}
                                                 </Text>
                                                 {totalBooks > booksPerPage && (
                                                     <div className="order-1 sm:order-2">
                                                         <Pagination
                                                             value={page}
                                                             onChange={setPage}
                                                             total={Math.ceil(totalBooks / booksPerPage)}
                                                             siblings={1}
                                                             color="pink"
                                                         />
                                                     </div>
                                                 )}
                                             </div>
                                         )}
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
