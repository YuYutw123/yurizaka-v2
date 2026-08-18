"use client";

import { useEffect, useState } from "react";
import { Box, Container, Grid, Center, Loader, Pagination, Select } from "@mantine/core";
import FeedAside from "./home-showcase/FeedAside";
import FeedCardsGrid from "./home-showcase/FeedCardsGrid";
// import EventsList from "./home-showcase/EventsList";
import FeedToolbar from "./home-showcase/FeedToolbar";
import type { HomeShowcaseData, ViewMode } from "@/types/home-showcase";
import { homeFeed } from "@/lib/strings";

export default function HomeShowcase() {
    const [view, setView] = useState<ViewMode>("grid");
    const [data, setData] = useState<HomeShowcaseData>({ feedItems: [], tags: [], books: [], events: [] });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // 公告分頁與頁數大小
    const [pageAnn, setPageAnn] = useState<number>(1);
    const [pageSizeAnn, setPageSizeAnn] = useState<number>(4);

    // 資訊分頁與頁數大小
    const [pageInfo, setPageInfo] = useState<number>(1);
    const [pageSizeInfo, setPageSizeInfo] = useState<number>(4);

    // 徵稿分頁與頁數大小
    const [pageSub, setPageSub] = useState<number>(1);
    const [pageSizeSub, setPageSizeSub] = useState<number>(4);

    useEffect(() => {
        const controller = new AbortController();

        async function loadPage() {
            setLoading(true);
            setError(null);

            try {
                // 一次性拉取較多文章（例如 200 筆）以便在前端分流與分頁
                const params = new URLSearchParams({ page: "1", size: "200" });
                const response = await fetch(`/api/home-showcase?${params.toString()}`, {
                    signal: controller.signal,
                    cache: "no-store",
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
            } catch (fetchError) {
                if (!controller.signal.aborted) {
                    console.error("Failed to load home showcase:", fetchError);
                    setError("無法載入首頁內容");
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        }

        void loadPage();

        return () => controller.abort();
    }, []);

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

    // 依類別進行前端過濾
    const announcements = data.feedItems.filter((item) => item.category === "公告");
    const info = data.feedItems.filter((item) => item.category === "資訊");
    const submissions = data.feedItems.filter((item) => item.category === "徵稿");

    // 依各自的分頁設定進行 Slice 切片
    const pagedAnn = announcements.slice((pageAnn - 1) * pageSizeAnn, pageAnn * pageSizeAnn);
    const pagedInfo = info.slice((pageInfo - 1) * pageSizeInfo, pageInfo * pageSizeInfo);
    const pagedSub = submissions.slice((pageSub - 1) * pageSizeSub, pageSub * pageSizeSub);

    return (
        <Box className="bg-[#f7eef4] px-0 md:px-8">
            <Container size="xl" className="px-6 py-12">
                <Grid gutter="md">
                    {/* 主內容欄位 */}
                    <Grid.Col span={{ base: 12, md: 8 }}>
                        <div className="space-y-6 mb-6">


                            {/* 資訊 */}
                            <Box className="mb-4 rounded-lg border border-[#f3d5e4] bg-white p-6 shadow-sm">
                                <FeedToolbar
                                    view={view}
                                    onViewChange={setView}
                                    title={"資訊"}
                                />
                                <Box className="relative mt-6">
                                    <FeedCardsGrid items={pagedInfo} />

                                    <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:justify-between px-3 py-2">
                                        {/* 行動版分頁 */}
                                        <div className="flex sm:hidden justify-center w-full">
                                            <Pagination
                                                value={pageInfo}
                                                onChange={setPageInfo}
                                                total={Math.max(1, Math.ceil(info.length / pageSizeInfo))}
                                                size="md"
                                                siblings={0}
                                                color="pink"
                                            />
                                        </div>

                                        {/* 電腦版分頁 */}
                                        <div className="hidden sm:flex justify-start">
                                            <Pagination
                                                value={pageInfo}
                                                onChange={setPageInfo}
                                                total={Math.max(1, Math.ceil(info.length / pageSizeInfo))}
                                                size="sm"
                                                siblings={1}
                                                color="pink"
                                            />
                                        </div>

                                        {/* 每頁顯示幾筆 */}
                                        <div className="flex items-center gap-2 text-sm text-[#6b5462] justify-center w-full sm:w-auto">
                                            <span>{homeFeed.paginationPerPage}</span>
                                            <Select
                                                value={String(pageSizeInfo)}
                                                onChange={(v) => {
                                                    setPageSizeInfo(Number(v));
                                                    setPageInfo(1);
                                                }}
                                                data={["4", "8", "10", "20"]}
                                                size="xs"
                                                styles={{ input: { width: 64 } }}
                                            />
                                            <span>{homeFeed.paginationSuffix}</span>
                                        </div>
                                    </div>
                                </Box>
                            </Box>

                            {/* 公告 */}
                            <Box className="mb-4 rounded-lg border border-[#f3d5e4] bg-white p-6 shadow-sm">
                                <FeedToolbar
                                    view={view}
                                    onViewChange={setView}
                                    title={"公告"}
                                />
                                <Box className="relative mt-6">
                                    <FeedCardsGrid items={pagedAnn} />

                                    <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:justify-between px-3 py-2">
                                        {/* 行動版分頁 */}
                                        <div className="flex sm:hidden justify-center w-full">
                                            <Pagination
                                                value={pageAnn}
                                                onChange={setPageAnn}
                                                total={Math.max(1, Math.ceil(announcements.length / pageSizeAnn))}
                                                size="md"
                                                siblings={0}
                                                color="pink"
                                            />
                                        </div>

                                        {/* 電腦版分頁 */}
                                        <div className="hidden sm:flex justify-start">
                                            <Pagination
                                                value={pageAnn}
                                                onChange={setPageAnn}
                                                total={Math.max(1, Math.ceil(announcements.length / pageSizeAnn))}
                                                size="sm"
                                                siblings={1}
                                                color="pink"
                                            />
                                        </div>

                                        {/* 每頁顯示幾筆 */}
                                        <div className="flex items-center gap-2 text-sm text-[#6b5462] justify-center w-full sm:w-auto">
                                            <span>{homeFeed.paginationPerPage}</span>
                                            <Select
                                                value={String(pageSizeAnn)}
                                                onChange={(v) => {
                                                    setPageSizeAnn(Number(v));
                                                    setPageAnn(1);
                                                }}
                                                data={["4", "8", "10", "20"]}
                                                size="xs"
                                                styles={{ input: { width: 64 } }}
                                            />
                                            <span>{homeFeed.paginationSuffix}</span>
                                        </div>
                                    </div>
                                </Box>
                            </Box>

                            {/* 徵稿 */}
                            <Box className="mb-4 rounded-lg border border-[#f3d5e4] bg-white p-6 shadow-sm">
                                <FeedToolbar
                                    view={view}
                                    onViewChange={setView}
                                    title={"徵稿"}
                                />
                                <Box className="relative mt-6">
                                    <FeedCardsGrid items={pagedSub} />

                                    <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row sm:justify-between px-3 py-2">
                                        {/* 行動版分頁 */}
                                        <div className="flex sm:hidden justify-center w-full">
                                            <Pagination
                                                value={pageSub}
                                                onChange={setPageSub}
                                                total={Math.max(1, Math.ceil(submissions.length / pageSizeSub))}
                                                size="md"
                                                siblings={0}
                                                color="pink"
                                            />
                                        </div>

                                        {/* 電腦版分頁 */}
                                        <div className="hidden sm:flex justify-start">
                                            <Pagination
                                                value={pageSub}
                                                onChange={setPageSub}
                                                total={Math.max(1, Math.ceil(submissions.length / pageSizeSub))}
                                                size="sm"
                                                siblings={1}
                                                color="pink"
                                            />
                                        </div>

                                        {/* 每頁顯示幾筆 */}
                                        <div className="flex items-center gap-2 text-sm text-[#6b5462] justify-center w-full sm:w-auto">
                                            <span>{homeFeed.paginationPerPage}</span>
                                            <Select
                                                value={String(pageSizeSub)}
                                                onChange={(v) => {
                                                    setPageSizeSub(Number(v));
                                                    setPageSub(1);
                                                }}
                                                data={["4", "8", "10", "20"]}
                                                size="xs"
                                                styles={{ input: { width: 64 } }}
                                            />
                                            <span>{homeFeed.paginationSuffix}</span>
                                        </div>
                                    </div>
                                </Box>
                            </Box>
                        </div>
                                           
                        {/* <EventsList events={data.events} /> */}
                    </Grid.Col>

                    {/* 右側 Aside 欄位 */}
                    <Grid.Col span={{ base: 12, md: 4 }} component="aside">
                        <FeedAside tags={data.tags} books={data.books} />
                    </Grid.Col>
                </Grid>
            </Container>
        </Box>
    );
}
