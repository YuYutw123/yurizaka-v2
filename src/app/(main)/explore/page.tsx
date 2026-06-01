import type { Metadata } from "next";
import Link from "next/link";
import { timeAgo } from "@/lib/utils";
import PageHero from "@/components/ui/PageHero";
import SectionHeading from "@/components/ui/SectionHeading";
import EmptyState from "@/components/ui/EmptyState";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import "@/styles/globals.css";

export const metadata: Metadata = {
    title: "探索 — 百合坂",
    description: "探索其他讀者的公開書單與最新評論",
};

interface ExploreList {
    id: string;
    name: string;
    description: string | null;
    share_slug: string;
    created_at: string;
    author: string | null;
    coverImages: string[];
    book_count: number;
}

interface ExploreComment {
    id: string;
    type: "article" | "book";
    content: string;
    createdAt: string;
    author: string;
    article: { id: string; title: string; slug: string } | null;
    book: { id: string; title: string; isbn: string; imageUrl: string | null; author: string | null } | null;
    rating: number | null;
}

async function fetchExplore(): Promise<{ lists: ExploreList[]; comments: ExploreComment[] }> {
    try {
        const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
        const res = await fetch(`${baseUrl}/api/explore`, { cache: "no-store" });
        if (!res.ok) return { lists: [], comments: [] };
        return res.json();
    } catch {
        return { lists: [], comments: [] };
    }
}

export default async function ExplorePage() {
    const { lists, comments } = await fetchExplore();

    return (
        <div className="min-h-screen bg-gradient-to-b from-brand-bg to-white">
            {/* ── Hero */}
            <PageHero title="探索" description="發現其他讀者的公開書單，閱讀最新評論" />

            <div className="mx-auto max-w-5xl px-4 sm:px-8 py-10 space-y-12">
                {/* ── 公開書單 */}
                <section>
                    <SectionHeading rightSlot={`${lists.length} 個書單`}>
                        公開書單
                    </SectionHeading>

                    {lists.length === 0 ? (
                        <EmptyState message="目前還沒有公開書單" />
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {lists.map((list) => (
                                <Link
                                    key={list.id}
                                    href={`/booklist/${list.share_slug}`}
                                    className="group relative flex flex-col rounded-2xl border border-brand-border bg-white shadow-sm hover:shadow-md hover:border-pink-300 transition duration-200 overflow-hidden"
                                >
                                    {/* 封面拼圖 */}
                                    <div className="h-32 bg-gradient-to-br from-pink-50 to-pink-100/50 flex items-center justify-center gap-1.5 p-3 overflow-hidden">
                                        {list.coverImages.length > 0 ? (
                                            <div className={`flex gap-1.5 h-full ${list.coverImages.length === 1 ? "justify-center" : ""}`}>
                                                {list.coverImages.map((img, i) => (
                                                    <div
                                                        key={i}
                                                        className={`overflow-hidden rounded-lg shadow-sm border border-white ${i === 0 && list.coverImages.length > 1 ? "w-20 h-full" : "w-16 h-full"
                                                            }`}
                                                    >
                                                        <img src={img} alt="" className="w-full h-full object-cover transition duration-300 group-hover:scale-105" />
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <BookCoverPlaceholder text="空書單" className="bg-transparent border-none text-pink-200 w-16" />
                                        )}
                                    </div>

                                    {/* 書單資訊 */}
                                    <div className="flex flex-col flex-1 p-4 gap-2">
                                        <h3 className="font-bold text-brand-text group-hover:text-pink-600 transition line-clamp-1">
                                            {list.name}
                                        </h3>
                                        {list.description && (
                                            <p className="text-xs text-brand-muted line-clamp-2 leading-relaxed">
                                                {list.description}
                                            </p>
                                        )}
                                        <div className="mt-auto flex items-center justify-between pt-2 border-t border-brand-line">
                                            <div className="flex items-center gap-1.5 text-xs text-brand-soft">
                                                <svg className="w-3.5 h-3.5 text-pink-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                </svg>
                                                {list.author ?? "匿名"}
                                            </div>
                                            <div className="flex items-center gap-1 text-xs text-[#a48a99]">
                                                <svg className="w-3.5 h-3.5 text-pink-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                                </svg>
                                                {list.book_count} 本
                                            </div>
                                        </div>
                                    </div>

                                    {/* Hover 箭頭 */}
                                    <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition duration-200">
                                        <div className="w-7 h-7 rounded-full bg-white/80 backdrop-blur-sm border border-pink-100 flex items-center justify-center shadow-sm">
                                            <svg className="w-3.5 h-3.5 text-pink-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* ── 最新評論 */}
                <section>
                    <SectionHeading rightSlot={`最近 ${comments.length} 筆`}>
                        最新評論
                    </SectionHeading>

                    {comments.length === 0 ? (
                        <EmptyState message="目前還沒有評論" />
                    ) : (
                        <div className="flex flex-col gap-3">
                            {comments.map((comment) => (
                                <div
                                    key={comment.id}
                                    className="rounded-2xl border border-brand-border bg-white shadow-sm hover:shadow-md hover:border-pink-300 transition duration-200 p-4"
                                >
                                    <div className="flex gap-3">
                                        {/* 書籍封面（書籍評論才有） */}
                                        {comment.type === "book" && comment.book && (
                                            <Link href={`/books/${comment.book.isbn}`} className="shrink-0">
                                                <div className="w-12 h-16 overflow-hidden rounded-lg border border-pink-100 bg-pink-50 shadow-sm">
                                                    {comment.book.imageUrl ? (
                                                        <img src={comment.book.imageUrl} alt={comment.book.title} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <BookCoverPlaceholder text="" className="bg-transparent border-none text-pink-200" />
                                                    )}
                                                </div>
                                            </Link>
                                        )}

                                        {/* 頭像（文章評論才有） */}
                                        {comment.type === "article" && (
                                            <div className="shrink-0 w-9 h-9 rounded-full bg-gradient-to-br from-pink-300 to-pink-500 flex items-center justify-center text-white text-sm font-bold shadow-sm">
                                                {comment.author.charAt(0).toUpperCase()}
                                            </div>
                                        )}

                                        <div className="flex-1 min-w-0">
                                            {/* 作者 + 時間 */}
                                            <div className="flex items-center gap-2 mb-1.5">
                                                <span className="text-sm font-semibold text-brand-text">{comment.author}</span>
                                                {/* 星星評分（書籍） */}
                                                {comment.rating !== null && (
                                                    <span className="flex items-center gap-0.5">
                                                        {Array.from({ length: 5 }).map((_, i) => (
                                                            <svg key={i} className={`w-3 h-3 ${i < comment.rating! ? "text-amber-400" : "text-brand-line"}`} fill="currentColor" viewBox="0 0 20 20">
                                                                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                            </svg>
                                                        ))}
                                                    </span>
                                                )}
                                                <span className="text-xs text-brand-soft">{timeAgo(comment.createdAt)}</span>
                                            </div>

                                            {/* 書籍標題（書籍評論） */}
                                            {comment.type === "book" && comment.book && (
                                                <Link
                                                    href={`/books/${comment.book.isbn}`}
                                                    className="inline-flex items-center gap-1 rounded-full border border-brand-border bg-pink-50 px-2.5 py-0.5 text-xs text-brand-muted hover:border-pink-300 hover:text-pink-600 transition mb-2"
                                                >
                                                    <svg className="w-3 h-3 shrink-0 text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                                    </svg>
                                                    <span className="truncate max-w-[200px]">《{comment.book.title}》</span>
                                                </Link>
                                            )}

                                            {/* 文章標題 badge（文章評論） */}
                                            {comment.type === "article" && comment.article && (
                                                <Link
                                                    href={`/posts/${comment.article.slug}`}
                                                    className="inline-flex items-center gap-1 rounded-full border border-pink-200 bg-pink-50 px-2.5 py-0.5 text-xs text-pink-600 hover:bg-pink-100 transition mb-2"
                                                >
                                                    <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                    </svg>
                                                    <span className="truncate max-w-[240px]">{comment.article.title}</span>
                                                </Link>
                                            )}

                                            {/* 評論文字 */}
                                            <p className="text-sm text-brand-text leading-relaxed line-clamp-3">
                                                {comment.content}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
