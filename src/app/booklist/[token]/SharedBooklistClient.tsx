"use client";

import { useState } from "react";
import Link from "next/link";
import { booklist as sbStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import EmptyState from "@/components/ui/EmptyState";
import ViewToggle from "@/components/ui/ViewToggle";

interface SharedBook {
    id: string;
    title: string;
    isbn: string;
    imageUrl: string | null;
    author: string | null;
    publisher: string | null;
    edition: string | null;
    language: string | null;
    publishDate: string | null;
    binding: string | null;
    rating: string | null;
    type: string | null;
    note: string;
    bookmarkedAt: string;
}

interface SharedList {
    name: string;
    description: string | null;
    created_at: string;
    author: string | null;
}

interface Props {
    list: SharedList;
    books: SharedBook[];
}

type ViewMode = "list" | "grid";

// ── Grid Card
function GridCard({ book, index }: { book: SharedBook; index: number }) {
    return (
        <article className="group flex flex-col rounded-2xl border border-[#f3d5e4] bg-white shadow-sm hover:shadow-md hover:border-pink-300 transition duration-300 overflow-hidden">
            {/* 封面 */}
            <div className="relative h-56 bg-gradient-to-b from-pink-50 to-pink-100/30 overflow-hidden">
                {book.imageUrl ? (
                    <img src={book.imageUrl} alt={book.title}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                ) : (
                    <BookCoverPlaceholder className="bg-transparent border-none text-pink-200 [&>svg]:w-10 [&>svg]:h-10 [&>svg]:opacity-100" text="" />
                )}
                {/* 序號浮標 */}
                <div className="absolute top-3 left-3 w-7 h-7 rounded-full bg-white/80 backdrop-blur-sm border border-pink-100 flex items-center justify-center text-xs font-bold text-pink-600 shadow-sm">
                    {index + 1}
                </div>
                {/* Hover overlay */}
                {book.isbn && (
                    <div className="absolute inset-0 bg-[#2d1c26]/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition duration-300">
                        <Link href={`/books/${book.isbn}`}
                            className="rounded-full bg-white px-4 py-1.5 text-sm font-semibold text-[#2d1c26] hover:bg-pink-50 transition">
                            {sbStr.viewBook}
                        </Link>
                    </div>
                )}
            </div>

            {/* 書籍資訊 */}
            <div className="flex flex-col flex-1 p-4 gap-2">
                <div>
                    {book.isbn ? (
                        <Link href={`/books/${book.isbn}`}
                            className="font-bold text-[#2d1c26] hover:text-pink-600 transition line-clamp-2 leading-snug">
                            {book.title}
                        </Link>
                    ) : (
                        <p className="font-bold text-[#2d1c26] line-clamp-2 leading-snug">{book.title}</p>
                    )}
                    {book.author && (
                        <p className="text-sm text-[#6b5462] mt-1 truncate">{book.author}</p>
                    )}
                </div>

                {/* 書籍 meta */}
                <div className="flex flex-wrap gap-1.5 mt-auto">
                    {book.edition && (
                        <span className="rounded-full border border-pink-200 bg-pink-50 px-2 py-0.5 text-[10px] font-semibold text-pink-600">
                            {book.edition}
                        </span>
                    )}
                    {book.type && (
                        <span className="rounded-full border border-[#d7dee7] bg-[#f8f9fb] px-2 py-0.5 text-[10px] text-[#6b5462]">
                            {book.type}
                        </span>
                    )}
                    {book.publishDate && (
                        <span className="rounded-full border border-[#d7dee7] bg-[#f8f9fb] px-2 py-0.5 text-[10px] text-[#a48a99]">
                            {formatDate(book.publishDate, { year: "numeric", month: "long" })}
                        </span>
                    )}
                </div>

                {/* 備註 */}
                {book.note && (
                    <p className="text-xs text-[#6b5462] italic line-clamp-2 border-l-2 border-pink-200 pl-2">
                        {book.note}
                    </p>
                )}
            </div>
        </article>
    );
}

// ── List Row
function ListRow({ book, index }: { book: SharedBook; index: number }) {
    return (
        <article className="group relative rounded-2xl border border-[#f3d5e4] bg-white shadow-sm hover:shadow-md hover:border-pink-300 transition duration-300 overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-pink-300 to-pink-100 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

            <div className="flex gap-5 p-5">
                {/* 序號 */}
                <div className="hidden sm:flex items-start pt-1 w-8 shrink-0">
                    <span className="text-2xl font-bold text-[#f3d5e4] select-none">
                        {String(index + 1).padStart(2, "0")}
                    </span>
                </div>

                {/* 封面 */}
                <div className="h-36 w-24 shrink-0 overflow-hidden rounded-xl border border-pink-100 bg-pink-50/50 shadow-sm">
                    {book.imageUrl ? (
                        <img src={book.imageUrl} alt={book.title}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    ) : (
                        <BookCoverPlaceholder className="bg-transparent border-none text-brand-soft" />
                    )}
                </div>

                {/* 主要資訊 */}
                <div className="flex-1 min-w-0 flex flex-col justify-between py-1 gap-3">
                    <div>
                        {/* 書名 */}
                        {book.isbn ? (
                            <Link href={`/books/${book.isbn}`}
                                className="block font-bold text-xl text-[#2d1c26] hover:text-pink-600 transition leading-tight mb-1.5 line-clamp-2">
                                {book.title}
                            </Link>
                        ) : (
                            <p className="font-bold text-xl text-[#2d1c26] leading-tight mb-1.5 line-clamp-2">{book.title}</p>
                        )}

                        {/* 作者 / 出版社 */}
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[#6b5462] mb-2">
                            {book.author && (
                                <span className="flex items-center gap-1">
                                    <svg className="w-3.5 h-3.5 text-pink-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                    </svg>
                                    {book.author}
                                </span>
                            )}
                            {book.publisher && <span className="text-[#a48a99]">{book.publisher}</span>}
                        </div>

                        {/* 書籍屬性 Badges */}
                        <div className="flex flex-wrap gap-1.5">
                            {book.edition && (
                                <span className="rounded-full border border-pink-200 bg-pink-50 px-2 py-0.5 text-[11px] font-semibold text-pink-600">
                                    {book.edition}
                                </span>
                            )}
                            {book.type && (
                                <span className="rounded-full border border-[#d7dee7] bg-[#f8f9fb] px-2 py-0.5 text-[11px] text-[#6b5462]">
                                    {book.type}
                                </span>
                            )}
                            {book.binding && (
                                <span className="rounded-full border border-[#d7dee7] bg-[#f8f9fb] px-2 py-0.5 text-[11px] text-[#6b5462]">
                                    {book.binding}
                                </span>
                            )}
                            {book.publishDate && (
                                <span className="rounded-full border border-[#d7dee7] bg-[#f8f9fb] px-2 py-0.5 text-[11px] text-[#a48a99]">
                                    {formatDate(book.publishDate, { year: "numeric", month: "long" })}
                                </span>
                            )}
                            {book.isbn && book.isbn.length >= 10 && (
                                <span className="rounded-full border border-[#d7dee7] bg-[#f8f9fb] px-2 py-0.5 text-[11px] text-[#a48a99] font-mono">
                                    ISBN {book.isbn}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* 備註 */}
                    {book.note && (
                        <blockquote className="border-l-2 border-pink-300 pl-3 py-0.5 italic text-sm text-[#6b5462] bg-pink-50/40 rounded-r-lg pr-3">
                            {book.note}
                        </blockquote>
                    )}
                </div>

                {/* 查看按鈕 */}
                {book.isbn && (
                    <div className="hidden sm:flex items-center shrink-0">
                        <Link href={`/books/${book.isbn}`}
                            className="rounded-xl border border-[#f3d5e4] bg-white px-4 py-2 text-xs font-semibold text-pink-600 hover:bg-pink-50 hover:border-pink-300 transition opacity-0 group-hover:opacity-100 translate-x-2 group-hover:translate-x-0 duration-200">
                            {sbStr.viewBook}
                        </Link>
                    </div>
                )}
            </div>
        </article>
    );
}

export default function SharedBooklistClient({ list, books }: Props) {
    const [viewMode, setViewMode] = useState<ViewMode>("list");

    const coverImages = books.filter((b) => b.imageUrl).slice(0, 3);

    return (
        <main className="min-h-screen bg-gradient-to-b from-[#fff0f7] via-[#fdf6fb] to-white">
            {/* ── Hero */}
            <div className="relative overflow-hidden">
                <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-pink-100/40 blur-3xl pointer-events-none" />
                <div className="absolute -bottom-12 -left-12 w-72 h-72 rounded-full bg-pink-200/30 blur-3xl pointer-events-none" />
                <div className="relative mx-auto max-w-4xl px-4 sm:px-8 pt-12">
                    <Link href="/explore" className="inline-flex items-center gap-1.5 text-xs text-pink-500 hover:text-pink-700 transition mb-8 group">
                        <svg className="w-3.5 h-3.5 transition group-hover:-translate-x-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                        {sbStr.backLink}
                    </Link>
                </div>
                <div className="relative mx-auto max-w-4xl px-4 sm:px-8 pb-10">

                    <div className="flex flex-col md:flex-row md:items-end gap-8">
                        <div className="flex-1">
                            <div className="inline-flex items-center gap-2 rounded-full border border-pink-200 bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-600 mb-4">
                                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                                    <path d="M19 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h13c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-4 6H8V6h7v2zm3 4H8v-2h10v2zm-3 4H8v-2h7v2z" />
                                </svg>
                                {sbStr.listShareBadge}
                            </div>
                            <h1 className="text-3xl sm:text-4xl font-bold text-[#2d1c26] leading-tight mb-3">
                                {list.name}
                            </h1>
                            {list.description && (
                                <p className="text-[#6b5462] text-base leading-relaxed mb-4 max-w-lg">
                                    {list.description}
                                </p>
                            )}
                            <div className="flex flex-wrap items-center gap-4 text-sm text-[#a48a99]">
                                {list.author && (
                                    <>
                                        <span className="flex items-center gap-1.5">
                                            <svg className="w-4 h-4 text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                            </svg>
                                            {list.author}
                                        </span>
                                        <span>·</span>
                                    </>
                                )}
                                <span className="flex items-center gap-1.5">
                                    <svg className="w-4 h-4 text-pink-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                    </svg>
                                    {sbStr.bookCount(books.length)}
                                </span>
                                <span>·</span>
                                <span>{new Date(list.created_at).toLocaleDateString("zh-TW")}</span>
                            </div>
                        </div>

                        {/* 封面拼貼 */}
                        {coverImages.length > 0 && (
                            <div className="flex items-end gap-2 shrink-0">
                                {coverImages.map((book, i) => (
                                    <div key={book.id}
                                        className={`overflow-hidden rounded-xl shadow-md border-2 border-white hover:-translate-y-1 transition-transform duration-200 ${i === 1 ? "w-24 h-32" : "w-20 h-28"}`}
                                        style={{ zIndex: coverImages.length - i }}>
                                        <img src={book.imageUrl!} alt={book.title} className="w-full h-full object-cover" />
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── 書籍列表 */}
            <div className="mx-auto max-w-4xl px-4 sm:px-8 pb-16">
                {/* 工具列 */}
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-[#f3d5e4] to-[#f3d5e4]" />
                        <span className="text-xs text-[#c9a8b8] font-medium tracking-widest uppercase whitespace-nowrap">
                            {sbStr.sectionLabel}
                        </span>
                    </div>

                    {/* Grid / List 切換 */}
                    <ViewToggle viewMode={viewMode} onChange={setViewMode} listTitle={sbStr.viewList} gridTitle={sbStr.viewGrid} />
                </div>

                {books.length === 0 ? (
                    <EmptyState message={sbStr.noBooks} />
                ) : viewMode === "grid" ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        {books.map((book, i) => <GridCard key={book.id} book={book} index={i} />)}
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {books.map((book, i) => <ListRow key={book.id} book={book} index={i} />)}
                    </div>
                )}

                {/* Footer */}
                <div className="mt-12 text-center">
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#f3d5e4] bg-white px-5 py-2.5 shadow-sm">
                        <span className="text-xs text-[#a48a99]">{sbStr.footerBy}</span>
                        <Link href="/" className="text-sm font-bold text-pink-600 hover:text-pink-700 transition">
                            {sbStr.backLink}
                        </Link>
                        <span className="text-xs text-[#a48a99]">{sbStr.footerService}</span>
                    </div>
                </div>
            </div>
        </main>
    );
}
