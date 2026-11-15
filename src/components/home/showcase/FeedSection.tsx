"use client";

import { useState } from "react";
import ShowcaseCard from "./ShowcaseCard";
import SectionBody from "./SectionBody";
import FeedList from "./FeedList";
import Paginator from "@/components/ui/Paginator";
import { homeQueue } from "./homeQueue";
import { useQueuedFetch } from "@/hooks/useQueuedFetch";
import type { FeedPage } from "@/types/home-showcase";
import { homeFeed } from "@/lib/strings";

type FeedSectionProps = {
    category: string;
    title: string;
};

const PAGE_SIZE_OPTIONS = [4, 8, 10, 20];
const DEFAULT_PAGE_SIZE = PAGE_SIZE_OPTIONS[0];

export default function FeedSection({ category, title }: FeedSectionProps) {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);

    const params = new URLSearchParams({ category, page: String(page), size: String(pageSize) });
    const { data, loading, error } = useQueuedFetch<FeedPage>(`/api/home/feed?${params}`, homeQueue);

    return (
        <ShowcaseCard
            title={
                <>
                    {homeFeed.sectionTitle} <span className="text-[#d63a7a]">{title}</span>
                </>
            }
        >
            <SectionBody loading={loading} error={error} hasData={data !== null} isEmpty={data?.total === 0}>
                <FeedList items={data?.items ?? []} />
                <Paginator
                    page={page}
                    total={data?.total ?? 0}
                    pageSize={pageSize}
                    onPageChange={setPage}
                    onPageSizeChange={(size) => {
                        setPageSize(size);
                        setPage(1);
                    }}
                    pageSizeOptions={PAGE_SIZE_OPTIONS}
                    disabled={loading}
                />
            </SectionBody>
        </ShowcaseCard>
    );
}
