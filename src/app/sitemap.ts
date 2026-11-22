import type { MetadataRoute } from "next";
import { unstable_rethrow } from "next/navigation";
import { absoluteUrl } from "@/lib/seo";
import {
    listBookEntries,
    listPublicBooklistEntries,
    listPublishedPostEntries,
    listVoteEntries,
    type SitemapEntry,
} from "@/lib/repositories/sitemapRepository";

// 資料來自 Supabase（no-store），每次請求即時產生，確保新文章 / 書籍立即出現
export const dynamic = "force-dynamic";

type ChangeFrequency = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

const STATIC_PAGES: { path: string; changeFrequency: ChangeFrequency; priority: number }[] = [
    { path: "/", changeFrequency: "daily", priority: 1.0 },
    { path: "/worklist", changeFrequency: "daily", priority: 0.9 },
    { path: "/explore", changeFrequency: "daily", priority: 0.8 },
    { path: "/explore/booklists", changeFrequency: "weekly", priority: 0.6 },
    { path: "/about", changeFrequency: "monthly", priority: 0.5 },
    { path: "/privacy", changeFrequency: "yearly", priority: 0.2 },
    { path: "/terms", changeFrequency: "yearly", priority: 0.2 },
];

/** 資料庫查詢失敗時（例如 CI 建置沒有真的資料庫）只略過該類別，不讓整個 sitemap 失敗 */
async function safely(load: () => Promise<SitemapEntry[]>, label: string): Promise<SitemapEntry[]> {
    try {
        return await load();
    } catch (err) {
        // Next.js 內部的控制流程錯誤（例如動態渲染訊號）必須往外丟，不能被吞掉
        unstable_rethrow(err);
        console.warn(`[sitemap] skip ${label}:`, err instanceof Error ? err.message : err);
        return [];
    }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const now = new Date().toISOString();
    const [posts, books, booklists, votes] = await Promise.all([
        safely(listPublishedPostEntries, "posts"),
        safely(listBookEntries, "books"),
        safely(listPublicBooklistEntries, "booklists"),
        safely(listVoteEntries, "votes"),
    ]);

    const toEntries = (entries: SitemapEntry[], changeFrequency: ChangeFrequency, priority: number) =>
        entries.map((e) => ({ url: absoluteUrl(e.path), lastModified: e.lastModified || now, changeFrequency, priority }));

    return [
        ...STATIC_PAGES.map((p) => ({ url: absoluteUrl(p.path), lastModified: now, changeFrequency: p.changeFrequency, priority: p.priority })),
        ...toEntries(posts, "monthly", 0.8),
        ...toEntries(books, "monthly", 0.7),
        ...toEntries(booklists, "weekly", 0.4),
        ...toEntries(votes, "daily", 0.5),
    ];
}
