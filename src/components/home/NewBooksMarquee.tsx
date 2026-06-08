"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Loader } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import { homeFeed } from "@/lib/strings";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import type { BookRecord } from "@/types/book";

export default function NewBooksMarquee() {
    const [books, setBooks] = useState<BookRecord[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        async function fetchNewBooks() {
            try {
                // Try to query specifically "近期新作品" category
                const res = await fetch(`/api/books?type=${encodeURIComponent("近期新作品")}&limit=15&sort=publish-date-desc`);
                if (res.ok) {
                    const data = await res.json();
                    if (data.books && data.books.length > 0) {
                        if (active) setBooks(data.books);
                        return;
                    }
                }

                // Fallback to all latest books if none are explicitly in "近期新作品"
                const fallbackRes = await fetch(`/api/books?limit=15&sort=publish-date-desc`);
                if (fallbackRes.ok) {
                    const data = await fallbackRes.json();
                    if (active) setBooks(data.books || []);
                }
            } catch (err) {
                console.error("Failed to fetch recent books", err);
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        }
        fetchNewBooks();
        return () => {
            active = false;
        };
    }, []);

    if (loading) {
        return (
            <div className="w-full py-8 flex flex-col items-center justify-center gap-2">
                <Loader color="pink" size="sm" />
            </div>
        );
    }

    if (books.length === 0) return null;

    return (
        <div className="w-full mb-8">
            {/* Top dashed divider matching the screenshot */}
            <div className="border-t border-dashed border-[#f3d5e4] pt-6 mb-6" />

            {/* Header row */}
            <div className="flex items-center justify-between mb-5">
                <div className="bg-pink-500 text-white px-5 py-1.5 font-bold text-xs md:text-sm rounded-lg shadow-sm flex items-center justify-center select-none">
                    {homeFeed.newBooksTitle}
                </div>
                <Link
                    href="/worklist"
                    className="flex items-center gap-0.5 text-xs md:text-sm font-semibold text-[#6b5462] hover:text-pink-600 transition"
                >
                    <span>{homeFeed.moreBooks}</span>
                    <IconChevronRight size={16} stroke={2} className="mt-0.5" />
                </Link>
            </div>

            {/* Horizontal scrolling cards container */}
            <div className="flex gap-4 overflow-x-auto pb-4 pt-1 scrollbar-thin scrollbar-thumb-pink-200 scrollbar-track-transparent -mx-4 px-4 sm:-mx-6 sm:px-6 md:mx-0 md:px-0">
                {books.map((book) => (
                    <Link
                        href={book.isbn ? `/books/${book.isbn}` : "/worklist"}
                        key={book.id}
                        className="flex-shrink-0 w-[110px] md:w-[80px] group flex flex-col"
                    >
                        {/* Book Cover Wrapper */}
                        <div className="relative w-full aspect-[3/4] rounded-xl overflow-hidden border border-[#f3d5e4] bg-pink-50/10 shadow-sm group-hover:border-pink-300 group-hover:shadow-md transition duration-200">

                            {book.image_url ? (
                                <img
                                    src={book.image_url}
                                    alt={book.title || ""}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                            ) : (
                                <BookCoverPlaceholder text={book.title || undefined} />
                            )}
                        </div>

                        {/* Book Title */}
                        <h4 className="text-xs md:text-sm font-semibold text-[#2d1c26] mt-2 group-hover:text-pink-600 transition duration-200 line-clamp-2 leading-snug w-full min-h-[2.5rem]">
                            {book.title}
                        </h4>
                    </Link>
                ))}
            </div>
        </div>
    );
}
