/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import { useState } from "react";
import Link from "next/link";
import SectionHeading from "@/components/ui/SectionHeading";
import { books as booksStr } from "@/lib/strings";

interface BookSeriesSectionProps {
    seriesName?: string;
    seriesBooks?: any[];
}

export default function BookSeriesSection({ seriesName, seriesBooks }: BookSeriesSectionProps) {
    const [viewMode, setViewMode] = useState<"cover" | "card">("cover");

    if (!seriesBooks || seriesBooks.length === 0) return null;

    return (
        <section className="rounded-2xl border border-[#f3d5e4] bg-white p-6 shadow-sm sm:p-8 overflow-hidden">
            <SectionHeading rightSlot={
                <div className="flex items-center gap-1 rounded-lg border border-pink-100 bg-pink-50/50 p-1">
                    <button
                        onClick={() => setViewMode("cover")}
                        className={`px-3 py-1 text-xs font-medium rounded transition ${viewMode === "cover" ? "bg-white text-pink-600 shadow-sm" : "text-pink-400 hover:text-pink-600"}`}
                    >
                        僅封面
                    </button>
                    <button
                        onClick={() => setViewMode("card")}
                        className={`px-3 py-1 text-xs font-medium rounded transition ${viewMode === "card" ? "bg-white text-pink-600 shadow-sm" : "text-pink-400 hover:text-pink-600"}`}
                    >
                        詳細資訊
                    </button>
                </div>
            }>
                {booksStr.bookRelations}
            </SectionHeading>

            <div className="mt-6 flex gap-4 overflow-x-auto pb-4 snap-x">
                {seriesBooks.map((sb, idx) => (
                    <Link
                        href={`/books/${sb.isbn || sb.id.split('-')[0]}`}
                        key={idx}
                        className={`flex-shrink-0 snap-start rounded-xl border border-pink-50 hover:bg-pink-50 hover:border-pink-300 hover:shadow-sm transition bg-white group ${viewMode === "cover" ? "w-28 p-2" : "w-64 flex items-start gap-3 p-3"}`}
                    >
                        {sb.image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={sb.image_url} alt={sb.title} className={`${viewMode === "cover" ? "w-full aspect-[2/3]" : "w-16 h-24"} object-cover rounded shadow-sm shrink-0`} />
                        ) : (
                            <div className={`${viewMode === "cover" ? "w-full aspect-[2/3]" : "w-16 h-24"} shrink-0`}>
                                <BookCoverPlaceholder size="sm" className="rounded" />
                            </div>
                        )}

                        {viewMode === "cover" && (
                            <div className="mt-2 text-center">
                                <span className="text-xs font-medium text-[#2d1c26] group-hover:text-pink-600 line-clamp-1">{sb.title}</span>
                            </div>
                        )}

                        {viewMode === "card" && (
                            <div className="flex flex-col gap-1 overflow-hidden py-1">
                                <span className="text-sm font-semibold text-[#2d1c26] group-hover:text-pink-600 line-clamp-2 leading-snug">{sb.title}</span>
                                {sb.series_comment && (
                                    <span className="inline-block py-0.5 rounded text-xs text-pink-400 font-medium w-fit">
                                        {sb.series_comment}
                                    </span>
                                )}
                            </div>
                        )}
                    </Link>
                ))}
            </div>
        </section>
    );
}
