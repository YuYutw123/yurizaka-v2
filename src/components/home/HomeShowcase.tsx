"use client";

import { useEffect, useRef, useState } from "react";
import { Box, Container, Grid, Center, Loader, Pagination, Select } from "@mantine/core";
import FeedAside from "./home-showcase/FeedAside";
import FeedCardsGrid from "./home-showcase/FeedCardsGrid";
import EventsList from "./home-showcase/EventsList";
import FeedToolbar from "./home-showcase/FeedToolbar";
import type { HomeShowcaseData, ViewMode } from "@/types/home-showcase";
import { homeFeed } from "@/lib/strings";


export default function HomeShowcase() {
    const [view, setView] = useState<ViewMode>("grid");
    const [data, setData] = useState<HomeShowcaseData>({ feedItems: [], tags: [], books: [], events: [] });
    const [loading, setLoading] = useState(true);
    const [feedLoading, setFeedLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [page, setPage] = useState<number>(1);
    const [pageSize, setPageSize] = useState<number>(4);
    const [total, setTotal] = useState<number>(0);
    const initialLoad = useRef(true);

    useEffect(() => {
        const controller = new AbortController();

        async function loadPage() {
            if (initialLoad.current) {
                setLoading(true);
            } else {
                setFeedLoading(true);
            }
            setError(null);

            try {
                const params = new URLSearchParams({ page: String(page), size: String(pageSize) });
                const response = await fetch(`/api/home-showcase?${params.toString()}`, {
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(`Failed to load home showcase: ${response.status}`);
                }
                
                const payload = await response.json();
                setData({
                    feedItems: payload.feedItems ?? [],
                    tags: payload.tags ?? [],
                    books: payload.books ?? [],
                    events: payload.events ?? [],
                });
                setTotal(Number(payload.total ?? 0));
            } catch (fetchError) {
                if (!controller.signal.aborted) {
                    console.error("Failed to load home showcase:", fetchError);
                    setError("無法載入首頁內容");
                }
            } finally {
                if (!controller.signal.aborted) {
                    if (initialLoad.current) {
                        setLoading(false);
                        initialLoad.current = false;
                    } else {
                        setFeedLoading(false);
                    }
                }
            }
        }

        void loadPage();

        return () => controller.abort();
    }, [page, pageSize]);

    // reset page when sort or pageSize changes
    useEffect(() => {
        setPage(1);
    }, [pageSize]);

    if (loading) {
        return (
            <Box className="bg-[#f7eef4] px-12 h-[100vh]">
                <Container size="xl" className="px-6 py-12">
                    <Center className="rounded-3xl px-6 py-10 text-[#1e1220]">
                        <Loader size="lg" color="rgba(255, 171, 227, 1)" />
                    </Center>
                </Container>
            </Box>
        );
    }

    if (error) {
        return (
            <Box className="bg-[#f7eef4] px-12">
                <Container size="xl" className="px-6 py-12">
                    <div className="rounded-3xl border border-[#f3d5e4] bg-white px-6 py-10 text-[#d63a7a] shadow-sm">
                        {error}
                    </div>
                </Container>
            </Box>
        );
    }

    return (
        <Box className="bg-[#f7eef4] px-0 md:px-8">
            <Container size="xl" className="px-6 py-12">
                <Grid gutter="md">
                    {/* Main content column */}
                    <Grid.Col span={{ base: 12, md: 8 }}>
                        <Box className="mb-4 rounded-lg border border-[#f3d5e4] bg-white p-6 shadow-sm">
                            <FeedToolbar
                                view={view}
                                onViewChange={setView}
                            />
                            <Box className="relative mt-6">
                                <FeedCardsGrid items={data.feedItems} />

                                {feedLoading && (
                                    <div className="absolute inset-0 z-30 flex items-center justify-center bg-white/60">
                                        <Loader size="lg" color="rgba(255,171,227,1)" />
                                    </div>
                                )}

                                <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:justify-between px-3 py-2">
                                    {/* 行動版分頁：按鈕大一點 (size="md")，不顯示過多兄弟頁數 (siblings=0) 避免溢出 */}
                                    <div className="flex sm:hidden justify-center w-full">
                                        <Pagination
                                            value={page}
                                            onChange={setPage}
                                            total={Math.max(1, Math.ceil(total / pageSize))}
                                            size="md"
                                            siblings={0}
                                            color="pink"
                                        />
                                    </div>

                                    {/* 電腦版分頁：標準大小 (size="sm")，顯示兄弟頁數 (siblings=1) */}
                                    <div className="hidden sm:flex justify-start">
                                        <Pagination
                                            value={page}
                                            onChange={setPage}
                                            total={Math.max(1, Math.ceil(total / pageSize))}
                                            size="sm"
                                            siblings={1}
                                            color="pink"
                                        />
                                    </div>

                                    {/* 每頁顯示幾筆 */}
                                    <div className="flex items-center gap-2 text-sm text-[#6b5462] justify-center w-full sm:w-auto">
                                        <span>{homeFeed.paginationPerPage}</span>
                                        <Select
                                            value={String(pageSize)}
                                            onChange={(v) => setPageSize(Number(v))}
                                            data={["4", "8", "10", "20"]}
                                            size="xs"
                                            styles={{ input: { width: 64 } }}
                                        />
                                        <span>{homeFeed.paginationSuffix}</span>
                                    </div>
                                </div>
                            </Box>
                        </Box>

                        <EventsList events={data.events} />
                    </Grid.Col>

                    {/* Aside column */}
                    <Grid.Col span={{ base: 12, md: 4 }} component="aside">
                        <FeedAside tags={data.tags} books={data.books} />
                    </Grid.Col>
                </Grid>
            </Container>
        </Box>
    );
}
