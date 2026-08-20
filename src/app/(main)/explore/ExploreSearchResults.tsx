"use client";

import { useState } from "react";
import Link from "next/link";
import { Tabs } from "@mantine/core";
import { explore as expStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import EmptyState from "@/components/ui/EmptyState";
import BookmarkButton from "@/components/books/BookmarkButton";

interface SearchBook {
    id: string;
    title: string | null;
    author: string | null;
    publisher: string | null;
    publish_date: string | null;
    isbn: string | null;
    image_url: string | null;
    description: string | null;
}

interface SearchArticle {
    id: string;
    title: string | null;
    description: string | null;
    content: string | null;
    slug: string | null;
    created_at: string;
    thunbnail: string | null;
}

interface SearchEvent {
    id: string;
    title: string | null;
    description: string | null;
    start_time: string | null;
    end_time: string | null;
    type: string | null;
    article_id: string | null;
}

interface ExploreSearchResultsProps {
    books: SearchBook[];
    articles: SearchArticle[];
    events: SearchEvent[];
    query: string;
}

type TabType = "all" | "books" | "articles" | "events";

export default function ExploreSearchResults({ books, articles, events, query }: ExploreSearchResultsProps) {
    const totalResults = books.length + articles.length + events.length;

    if (totalResults === 0) {
        return <EmptyState message={expStr.searchEmpty} className="mt-8" />;
    }

    return (
        <div className="space-y-4">
            {/* Summary bar */}
            <div className="flex items-center justify-between  pb-3">
                <h2 className="text-base font-bold text-[#2d1c26]">
                    {expStr.searchResultsTitle}：<span className="text-pink-600">「{query}」</span>
                </h2>
                <span className="text-xs text-[#a48a99] bg-pink-50 border border-[#f3d5e4] rounded-full px-2.5 py-1">{expStr.totalResults(totalResults)}</span>
            </div>

            {/* Mantine Tabs */}
            <Tabs 
                defaultValue="all" 
                color="pink" 
                variant="default"
                classNames={{
                    tab: "text-[#6b5462] hover:text-pink-600 data-[active]:text-pink-600 transition-colors"
                }}
            >
                <Tabs.List>
                    <Tabs.Tab value="all" className="text-sm font-medium">
                        {expStr.tabAll} ({totalResults})
                    </Tabs.Tab>
                    {books.length > 0 && (
                        <Tabs.Tab value="books" className="text-sm font-medium">
                            {expStr.tabBooks} ({books.length})
                        </Tabs.Tab>
                    )}
                    {articles.length > 0 && (
                        <Tabs.Tab value="articles" className="text-sm font-medium">
                            {expStr.tabArticles} ({articles.length})
                        </Tabs.Tab>
                    )}
                    {events.length > 0 && (
                        <Tabs.Tab value="events" className="text-sm font-medium">
                            {expStr.tabEvents} ({events.length})
                        </Tabs.Tab>
                    )}
                </Tabs.List>

                <div className="pt-5">
                    {/* ALL */}
                    <Tabs.Panel value="all">
                        <div className="space-y-8">
                            {books.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-bold text-[#6b5462] border-l-2 border-pink-300 pl-2 mb-3 uppercase tracking-wide">
                                        {expStr.booksCount(books.length)}
                                    </h3>
                                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {books.slice(0, 6).map((book) => (
                                            <BookCard key={book.id} book={book} />
                                        ))}
                                    </div>
                                </div>
                            )}
                            {articles.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-bold text-[#6b5462] border-l-2 border-pink-300 pl-2 mb-3 uppercase tracking-wide">
                                        {expStr.articlesCount(articles.length)}
                                    </h3>
                                    <div className="grid gap-3">
                                        {articles.slice(0, 4).map((article) => (
                                            <ArticleCard key={article.id} article={article} />
                                        ))}
                                    </div>
                                </div>
                            )}
                            {events.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-bold text-[#6b5462] border-l-2 border-pink-300 pl-2 mb-3 uppercase tracking-wide">
                                        {expStr.eventsCount(events.length)}
                                    </h3>
                                    <div className="grid gap-3">
                                        {events.slice(0, 4).map((event) => (
                                            <EventCard key={event.id} event={event} />
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </Tabs.Panel>

                    {/* BOOKS */}
                    <Tabs.Panel value="books">
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {books.map((book) => (
                                <BookCard key={book.id} book={book} />
                            ))}
                        </div>
                    </Tabs.Panel>

                    {/* ARTICLES */}
                    <Tabs.Panel value="articles">
                        <div className="grid gap-3">
                            {articles.map((article) => (
                                <ArticleCard key={article.id} article={article} />
                            ))}
                        </div>
                    </Tabs.Panel>

                    {/* EVENTS */}
                    <Tabs.Panel value="events">
                        <div className="grid gap-3">
                            {events.map((event) => (
                                <EventCard key={event.id} event={event} />
                            ))}
                        </div>
                    </Tabs.Panel>
                </div>
            </Tabs>
        </div>
    );
}

/* Sub-components for results */

function BookCard({ book }: { book: SearchBook }) {
    return (
        <div className="relative group">
            <Link
                href={`/books/${book.isbn ? encodeURIComponent(book.isbn) : book.id.substring(0, 8)}`}
                className="flex h-full gap-4 rounded-2xl border border-brand-border bg-white p-3 hover:shadow-md hover:border-pink-300 transition duration-200"
            >
                <div className="w-16 h-22 shrink-0 overflow-hidden rounded-lg border border-pink-100 bg-pink-50 shadow-sm relative">
                    {book.image_url ? (
                        <img src={book.image_url} alt={book.title || ""} className="w-full h-full object-cover" />
                    ) : (
                        <BookCoverPlaceholder text={book.title || undefined} className="bg-transparent border-none text-pink-200" />
                    )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5 pr-8">
                    <div>
                        <h4 className="text-sm font-semibold text-brand-black line-clamp-1 break-words">
                            {book.title || expStr.unknownBook}
                        </h4>
                        <p className="text-xs text-brand-muted truncate mt-0.5">{expStr.authorPrefix(book.author || "—")}</p>
                        <p className="text-xs text-brand-muted truncate">{expStr.publisherPrefix(book.publisher || "—")}</p>
                    </div>
                    {book.publish_date && (
                        <span className="text-[10px] text-brand-soft">{book.publish_date}</span>
                    )}
                </div>
            </Link>
            <div className="absolute top-2 right-2 z-10">
                <BookmarkButton bookId={book.id} size="sm" />
            </div>
        </div>
    );
}

function ArticleCard({ article }: { article: SearchArticle }) {
    return (
        <Link
            href={`/posts/${article.slug}`}
            className="group flex gap-4 rounded-2xl border border-brand-border bg-white p-4 hover:shadow-md hover:border-pink-300 transition duration-200"
        >
            {article.thunbnail && (
                <div className="w-20 h-14 shrink-0 overflow-hidden rounded-lg border border-pink-100 bg-pink-50 shadow-sm hidden sm:block">
                    <img src={article.thunbnail} alt={article.title || ""} className="w-full h-full object-cover" />
                </div>
            )}
            <div className="flex-1 min-w-0">
                <h4 className="font-semibold text-brand-black group-hover:text-pink-600 transition-colors line-clamp-1 break-words">
                    {article.title || expStr.unknownArticle}
                </h4>
                {article.description && (
                    <p className="text-xs text-brand-muted line-clamp-1 mt-1 leading-relaxed break-words">{article.description}</p>
                )}
                <div className="flex items-center gap-2 mt-2">
                    <span className="text-[10px] text-brand-soft">
                        {formatDate(article.created_at)}
                    </span>
                </div>
            </div>
        </Link>
    );
}

function EventCard({ event }: { event: SearchEvent }) {
    const detailsHref = event.article_id ? `/posts/${event.article_id}` : null;
    const content = (
        <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5">
                <span className="text-[10px] font-bold tracking-wider text-pink-600 bg-pink-50 px-2 py-0.5 rounded border border-pink-100">
                    {event.type || expStr.defaultEvent}
                </span>
                {(event.start_time || event.end_time) && (
                    <span className="text-[10px] text-brand-soft">
                        {formatDate(event.start_time)}
                        {event.end_time ? ` ~ ${formatDate(event.end_time)}` : ""}
                    </span>
                )}
            </div>
            <h4 className="font-bold text-[#1e1220] group-hover:text-pink-600 transition-colors line-clamp-2 break-words">
                {event.title || expStr.unknownEvent}
            </h4>
            {event.description && (
                <p className="text-xs text-brand-muted mt-1 leading-relaxed line-clamp-2">{event.description}</p>
            )}
        </div>
    );

    return detailsHref ? (
        <Link
            href={detailsHref}
            className="group flex gap-4 rounded-2xl border border-brand-border bg-white p-4 hover:shadow-md hover:border-pink-300 transition duration-200"
        >
            {content}
        </Link>
    ) : (
        <div className="group flex gap-4 rounded-2xl border border-brand-border bg-white p-4">
            {content}
        </div>
    );
}
