"use client";

import { segmentedGroupClass, segmentedItemClass } from "@/components/ui/segmentedStyles";
import { bookPath } from "@/lib/bookUrl";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import { useState } from "react";
import Link from "next/link";
import SectionHeading from "@/components/ui/SectionHeading";
import OverflowTooltip from "@/components/ui/OverflowTooltip";
import { books as booksStr } from "@/lib/strings";
import Chip from "@/components/ui/Chip";
import { formatDate } from "@/lib/utils";

export type SeriesBook = {
    id: string;
    title: string | null;
    isbn: string | null;
    image_url: string | null;
    series_comment: string | null;
    author: string | null;
    publisher: string | null;
    publish_date: string | null;
    edition: string | null;
    binding: string | null;
};

interface BookSeriesSectionProps {
    seriesName?: string;
    seriesBooks?: SeriesBook[];
}

export default function BookSeriesSection({ seriesName, seriesBooks }: BookSeriesSectionProps) {
    const [viewMode, setViewMode] = useState<"cover" | "card">("cover");

    if (!seriesBooks || seriesBooks.length === 0) return null;

    return (
        <section className="rounded-2xl border border-brand-border bg-white p-6 shadow-sm sm:p-8 overflow-hidden">
            <SectionHeading rightSlot={
                <div className={segmentedGroupClass} role="group">
                    <button
                        type="button"
                        onClick={() => setViewMode("cover")}
                        aria-pressed={viewMode === "cover"}
                        className={segmentedItemClass(viewMode === "cover", "px-3 py-1")}
                    >
                        {booksStr.seriesViewCover}
                    </button>
                    <button
                        type="button"
                        onClick={() => setViewMode("card")}
                        aria-pressed={viewMode === "card"}
                        className={segmentedItemClass(viewMode === "card", "px-3 py-1")}
                    >
                        {booksStr.seriesViewCard}
                    </button>
                </div>
            }>
                {booksStr.bookRelations}
            </SectionHeading>

            <div className="mt-6 flex gap-4 overflow-x-auto pb-4 snap-x">
                {seriesBooks.map((sb, idx) => (
                    <OverflowTooltip key={idx} label={sb.title ?? booksStr.unnamedBook} className="flex shrink-0 snap-start">
                        <Link
                            href={bookPath(sb) ?? "/worklist"}
                            className={`rounded-xl border border-pink-50 hover:bg-pink-50 hover:border-pink-300 hover:shadow-sm transition bg-white group ${viewMode === "cover" ? "w-28 p-2" : "w-72 flex items-start gap-3 p-3"}`}
                        >
                            {sb.image_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={sb.image_url} alt={sb.title ?? booksStr.unnamedBook} className={`${viewMode === "cover" ? "w-full aspect-[2/3]" : "w-16 h-24"} object-cover rounded shadow-sm shrink-0`} />
                            ) : (
                                <div className={`${viewMode === "cover" ? "w-full aspect-[2/3]" : "w-16 h-24"} shrink-0`}>
                                    <BookCoverPlaceholder size="sm" className="rounded" />
                                </div>
                            )}

                            {viewMode === "cover" && (
                                <div className="mt-2 text-center">
                                    <span data-truncate className="text-xs font-medium text-[#2d1c26] group-hover:text-pink-600 line-clamp-1">{sb.title}</span>
                                </div>
                            )}

                            {viewMode === "card" && <SeriesBookDetails book={sb} />}
                        </Link>
                    </OverflowTooltip>
                ))}
            </div>
        </section>
    );
}

/** 詳細資訊模式：書名、系列備註、作者、出版社與出版日、版本與裝訂 */
function SeriesBookDetails({ book }: { book: SeriesBook }) {
    const publishLine = [book.publisher, book.publish_date ? formatDate(book.publish_date) : null].filter(Boolean).join(" · ");
    const tags = [book.edition, book.binding].filter((tag): tag is string => Boolean(tag));

    return (
        <div className="flex min-w-0 flex-1 flex-col gap-1 overflow-hidden py-0.5">
            <span data-truncate className="text-sm font-semibold text-brand-text group-hover:text-pink-600 line-clamp-2 leading-snug">
                {book.title ?? booksStr.unnamedBook}
            </span>
            {book.series_comment && <span className="text-xs font-medium text-pink-500">{book.series_comment}</span>}
            {book.author && <span className="truncate text-xs text-brand-muted">{book.author}</span>}
            {publishLine && <span className="truncate text-xs text-brand-soft">{publishLine}</span>}
            {tags.length > 0 && (
                <div className="mt-auto flex flex-wrap gap-1 pt-1">
                    {tags.map((tag) => (
                        <Chip key={tag} size="xs" tone="neutral">{tag}</Chip>
                    ))}
                </div>
            )}
        </div>
    );
}
