import { cache } from "react";
import { notFound } from "next/navigation";
import { getSharedBooklist } from "@/lib/repositories/sharedBooklistRepository";
import { NO_INDEX, buildMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import SharedBooklist from "./SharedBooklist";
import "@/styles/globals.css";
import { booklist as blStr } from "@/lib/strings";

type Params = { params: Promise<{ token: string }> };

/**
 * 直接查資料庫（不經過自己的 API）；generateMetadata 與頁面共用同一次查詢。
 * 資料庫錯誤時往外丟（回應 500），不要當成書單不存在（404），以免搜尋引擎移除收錄。
 */
const fetchSharedList = cache((slug: string) => getSharedBooklist(slug));

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { token } = await params;
    const data = await fetchSharedList(token);
    if (!data) return { title: blStr.notFound, robots: NO_INDEX };
    // 以第一本有封面的書作為分享圖
    const cover = (data.books as { imageUrl?: string | null }[]).find((b) => b.imageUrl)?.imageUrl ?? null;

    return buildMetadata({
        title: blStr.metaTitle(data.list.name),
        description: data.list.description || blStr.metaDesc(data.books.length),
        path: `/booklist/${token}`,
        images: cover ? [{ url: cover, alt: data.list.name }] : undefined,
    });
}

export default async function SharedBooklistPage({ params }: Params) {
    const { token } = await params;
    const data = await fetchSharedList(token);
    if (!data) notFound();

    return <SharedBooklist list={data.list} books={data.books} />;
}
