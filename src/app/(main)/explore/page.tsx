import { seo as seoStr } from "@/lib/strings";
import { getExploreFeed } from "@/lib/repositories/exploreRepository";
import { bookPath } from "@/lib/bookUrl";
import { buildMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import Link from "next/link";
import { timeAgo } from "@/lib/utils";
import SectionHeading from "@/components/ui/SectionHeading";
import EmptyState from "@/components/ui/EmptyState";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { explore as expStr, votes as voteStr } from "@/lib/strings";
import { buildIlikeOr, normalizeSearchTerm } from "@/lib/searchTerm";
import { countVoters, listVoteCampaigns } from "@/lib/repositories/voteRepository";
import VoteCampaignCard from "@/components/votes/VoteCampaignCard";
import type { VoteCampaign } from "@/types/vote";
import ExploreSearch from "./ExploreSearch";
import ExploreSearchResults from "./ExploreSearchResults";
import "@/styles/globals.css";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export async function generateMetadata(props: { searchParams: SearchParams }): Promise<Metadata> {
    const searchParams = await props.searchParams;
    const query = normalizeSearchTerm(searchParams.q);
    const base = buildMetadata({ title: expStr.metaTitle, description: expStr.metaDesc, path: "/explore" });
    // 搜尋結果頁內容重複性高，不收錄，canonical 指回探索頁
    return query ? { ...base, title: seoStr.searchTitle(query), robots: { index: false, follow: true } } : base;
}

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

/** 直接查資料庫（不經過自己的 API，省下一次對外連線與一個伺服器函式） */
async function fetchExplore(): Promise<{ lists: ExploreList[]; comments: ExploreComment[] }> {
    try {
        return (await getExploreFeed()) as { lists: ExploreList[]; comments: ExploreComment[] };
    } catch (err) {
        console.error("Failed to load explore feed:", err instanceof Error ? err.message : err);
        return { lists: [], comments: [] };
    }
}

/** 探索頁最多顯示幾個投票活動（進行中的排最前面） */
const MAX_VOTE_CAMPAIGNS = 6;

/** 投票活動與各自的投票人數；查詢失敗時不顯示這個區塊，不影響探索頁其他內容 */
async function fetchVoteCampaigns(): Promise<{ campaign: VoteCampaign; voterCount: number }[]> {
    try {
        const campaigns = (await listVoteCampaigns()).slice(0, MAX_VOTE_CAMPAIGNS);
        return await Promise.all(campaigns.map(async (campaign) => ({ campaign, voterCount: await countVoters(campaign.id) })));
    } catch (err) {
        console.error("Failed to load vote campaigns:", err instanceof Error ? err.message : err);
        return [];
    }
}

async function fetchSearchResults(q: string) {
    const supabase = getSupabaseAdmin();
    // 搜尋字詞來自網址：清理後才放進篩選條件（見 lib/searchTerm.ts）
    const booksFilter = buildIlikeOr(["title", "author", "publisher", "description"], q);
    const articlesFilter = buildIlikeOr(["title", "content", "description"], q);
    const eventsFilter = buildIlikeOr(["title", "description"], q);
    if (!booksFilter || !articlesFilter || !eventsFilter) {
        return { books: [], articles: [], events: [] };
    }

    const [booksRes, articlesRes, eventsRes] = await Promise.all([
        supabase
            .from("books")
            .select("id, title, author, publisher, publish_date, isbn, image_url, description")
            .or(booksFilter)
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .limit(20),
        supabase
            .from("articles")
            .select("id, title, description, content, slug, created_at, thunbnail")
            .or(articlesFilter)
            .eq("status", "published")
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .limit(20),
        supabase
            .from("events")
            .select("id, title, description, start_time, end_time, type, article_id")
            .or(eventsFilter)
            .is("deleted_at", null)
            .order("start_time", { ascending: false })
            .limit(20)
    ]);

    return {
        books: booksRes.data || [],
        articles: articlesRes.data || [],
        events: eventsRes.data || []
    };
}


export default async function ExplorePage(props: {
    searchParams: SearchParams;
}) {
    const searchParams = await props.searchParams;
    const query = normalizeSearchTerm(searchParams.q);

    const [{ lists, comments }, voteCampaigns] = await Promise.all([fetchExplore(), query ? [] : fetchVoteCampaigns()]);
    const searchResults = query ? await fetchSearchResults(query) : null;

    // ── 投票活動（沒有活動時不顯示）
    const votesContent = voteCampaigns.length > 0 && (
        <section>
            <SectionHeading rightSlot={
                <span className="text-xs font-medium text-[#a48a99] bg-pink-50 px-2.5 py-1 rounded-full border border-[#f3d5e4]">
                    {voteStr.campaignsCount(voteCampaigns.length)}
                </span>
            }>
                {voteStr.sectionTitle}
            </SectionHeading>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {voteCampaigns.map(({ campaign, voterCount }) => (
                    <VoteCampaignCard key={campaign.id} campaign={campaign} voterCount={voterCount} />
                ))}
            </div>
        </section>
    );

    // ── Lists Tab
    const listsContent = (
        <section>
            <SectionHeading rightSlot={
                <span className="text-xs font-medium text-[#a48a99] bg-pink-50 px-2.5 py-1 rounded-full border border-[#f3d5e4]">
                    {expStr.listsCount(lists.length)}
                </span>
            }>
                {expStr.publicLists}
            </SectionHeading>

            {lists.length === 0 ? (
                <EmptyState message={expStr.noLists} />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {lists.map((list) => (
                        <Link
                            key={list.id}
                            href={`/booklist/${list.share_slug}`}
                            className="group relative flex flex-col rounded-2xl border border-[#f3d5e4] bg-white shadow-sm hover:shadow-md hover:border-pink-300 transition duration-200 overflow-hidden"
                        >
                            {/* Cover mosaic */}
                            <div className="h-28 bg-gradient-to-br from-[#fff0f7] to-pink-100/50 flex items-center justify-center gap-1.5 p-3 overflow-hidden">
                                {list.coverImages.length > 0 ? (
                                    <div className={`flex gap-1.5 h-full ${list.coverImages.length === 1 ? "justify-center" : ""}`}>
                                        {list.coverImages.map((img, i) => (
                                            <div
                                                key={i}
                                                className={`overflow-hidden rounded-lg shadow-sm border border-white/80 ${i === 0 && list.coverImages.length > 1 ? "w-20 h-full" : "w-14 h-full"
                                                    }`}
                                            >
                                                <img src={img} alt="" className="w-full h-full object-cover transition duration-300 group-hover:scale-105" />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <BookCoverPlaceholder size="sm" bordered={false} label={list.book_count > 0 ? undefined : expStr.emptyList} className="w-16" />
                                )}
                            </div>

                            {/* Info */}
                            <div className="flex flex-col flex-1 p-4 gap-1.5">
                                <h3 className="font-bold text-[#2d1c26] group-hover:text-pink-600 transition line-clamp-1 text-sm break-words">
                                    {list.name}
                                </h3>
                                {list.description && (
                                    <p className="text-xs text-[#a48a99] line-clamp-2 leading-relaxed">
                                        {list.description}
                                    </p>
                                )}
                                <div className="mt-auto flex items-center justify-between pt-2.5 border-t border-[#f9eef4]">
                                    <div className="flex items-center gap-1.5 text-xs text-[#a48a99]">
                                        <svg className="w-3.5 h-3.5 text-pink-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                        </svg>
                                        <span className="truncate max-w-[100px]">{list.author ?? expStr.anonymous}</span>
                                    </div>
                                    <div className="flex items-center gap-1 text-xs text-[#a48a99]">
                                        <svg className="w-3.5 h-3.5 text-pink-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                        </svg>
                                        {list.book_count} {expStr.booksUnit}
                                    </div>
                                </div>
                            </div>

                            {/* Arrow hint */}
                            <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition duration-200">
                                <div className="w-6 h-6 rounded-full bg-white/90 backdrop-blur-sm border border-pink-100 flex items-center justify-center shadow-sm">
                                    <svg className="w-3 h-3 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                    </svg>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
            
            {lists.length > 0 && (
                <div className="mt-6 flex justify-center">
                    <Link
                        href="/explore/booklists"
                        className="inline-flex items-center gap-2 rounded-full border border-pink-200 bg-white px-5 py-2 text-sm font-semibold text-pink-600 hover:bg-pink-50 hover:border-pink-300 transition shadow-sm"
                    >
                        {expStr.moreBooklists}
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                    </Link>
                </div>
            )}
        </section>
    );

    // ── Comments Tab
    const commentsContent = (
        <section>
            <SectionHeading rightSlot={
                <span className="text-xs font-medium text-[#a48a99] bg-pink-50 px-2.5 py-1 rounded-full border border-[#f3d5e4]">
                    {expStr.commentsCount(comments.length)}
                </span>
            }>
                {expStr.latestComments}
            </SectionHeading>

            {comments.length === 0 ? (
                <EmptyState message={expStr.noComments} />
            ) : (
                <div className="flex flex-col gap-3">
                    {comments.map((comment) => (
                        <div
                            key={comment.id}
                            className="rounded-2xl border border-[#f3d5e4] bg-white shadow-sm hover:shadow-md hover:border-pink-300 transition duration-200 p-4"
                        >
                            <div className="flex gap-3">
                                {/* Book cover for book comments */}
                                {comment.type === "book" && comment.book && (
                                    <Link href={bookPath(comment.book) ?? "/worklist"} className="shrink-0">
                                        <div className="w-11 h-[60px] overflow-hidden rounded-lg border border-pink-100 bg-pink-50 shadow-sm">
                                            {comment.book.imageUrl ? (
                                                <img src={comment.book.imageUrl} alt={comment.book.title} className="w-full h-full object-cover" />
                                            ) : (
                                                <BookCoverPlaceholder size="xs" bordered={false} />
                                            )}
                                        </div>
                                    </Link>
                                )}

                                {/* Avatar for article comments */}
                                {comment.type === "article" && (
                                    <div className="shrink-0 w-8 h-8 rounded-full bg-gradient-to-br from-pink-300 to-pink-500 flex items-center justify-center text-white text-xs font-bold shadow-sm">
                                        {comment.author.charAt(0).toUpperCase()}
                                    </div>
                                )}

                                <div className="flex-1 min-w-0">
                                    {/* Author + time + rating */}
                                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                        <span className="text-sm font-semibold text-[#2d1c26]">{comment.author || expStr.defaultReader}</span>
                                        {comment.rating !== null && (
                                            <span className="flex items-center gap-0.5">
                                                {Array.from({ length: 5 }).map((_, i) => (
                                                    <svg key={i} className={`w-3 h-3 ${i < comment.rating! ? "text-amber-400" : "text-[#f3d5e4]"}`} fill="currentColor" viewBox="0 0 20 20">
                                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                    </svg>
                                                ))}
                                            </span>
                                        )}
                                        <span className="text-xs text-[#a48a99]">{timeAgo(comment.createdAt)}</span>
                                    </div>

                                    {/* Book title badge */}
                                    {comment.type === "book" && comment.book && (
                                        <Link
                                            href={bookPath(comment.book) ?? "/worklist"}
                                            className="inline-flex items-center gap-1 rounded-full border border-[#f3d5e4] bg-pink-50 px-2.5 py-0.5 text-xs text-[#6b5462] hover:border-pink-300 hover:text-pink-600 transition mb-2"
                                        >
                                            <svg className="w-3 h-3 shrink-0 text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                            </svg>
                                            <span className="truncate max-w-[200px]">《{comment.book.title}》</span>
                                        </Link>
                                    )}

                                    {/* Article title badge */}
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

                                    {/* Comment content */}
                                    <p className="text-sm text-[#2d1c26] leading-relaxed line-clamp-3">
                                        {comment.content}
                                    </p>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );

    return (
        <div className="min-h-screen bg-gradient-to-b from-[#fff6fb] to-white">

            {/* ── Hero Section */}
            <section className="relative overflow-hidden">
                {/* Ambient orbs */}
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-pink-100/60 blur-[100px]" />
                    <div className="absolute -bottom-16 -left-16 w-80 h-80 rounded-full bg-pink-200/40 blur-[80px]" />
                </div>

                <div className="relative mx-auto max-w-5xl px-4 sm:px-8 pt-10 pb-8">
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 relative z-10">
                        {/* Title + desc */}
                        <div>
                            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[#2d1c26] tracking-tight mb-2">
                                {expStr.pageTitle}
                            </h1>
                            <p className="text-[#6b5462] text-sm sm:text-base max-w-md leading-relaxed">
                                {expStr.pageDesc}
                            </p>
                        </div>

                        {/* Live stats */}
                        <div className="flex items-center gap-3 shrink-0">
                            <div className="flex flex-col items-center px-4 py-2.5 rounded-2xl border border-[#f3d5e4] bg-white shadow-sm">
                                <span className="text-xl font-bold text-[#2d1c26]">{lists.length}</span>
                                <span className="text-[10px] text-[#a48a99] mt-0.5">{expStr.publicLists}</span>
                            </div>
                            {/* <div className="flex flex-col items-center px-4 py-2.5 rounded-2xl border border-[#f3d5e4] bg-white shadow-sm">
                                <span className="text-xl font-bold text-[#2d1c26]">{comments.length}</span>
                                <span className="text-[10px] text-[#a48a99] mt-0.5">{expStr.latestComments}</span>
                            </div> */}
                        </div>
                    </div>
                </div>
            </section>

            {/* ── Content Layout */}
            <div className="mx-auto max-w-5xl px-4 sm:px-8 py-8">
                <ExploreSearch />

                {searchResults ? (
                    <div className="mt-8 animate-fade-in">
                        <ExploreSearchResults
                            books={searchResults.books}
                            articles={searchResults.articles}
                            events={searchResults.events}
                            query={query}
                        />
                    </div>
                ) : (
                    <div className="space-y-12 mt-8 animate-fade-in">
                        {votesContent}
                        {listsContent}
                        {/* {commentsContent} */}
                    </div>
                )}
            </div>
        </div>
    );
}
