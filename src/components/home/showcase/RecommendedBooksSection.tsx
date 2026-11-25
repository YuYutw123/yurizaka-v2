"use client";

import Link from "next/link";
import { bookPath } from "@/lib/bookUrl";
import ShowcaseCard from "./ShowcaseCard";
import SectionBody from "./SectionBody";
import { homeQueue } from "./homeQueue";
import { useQueuedFetch } from "@/hooks/useQueuedFetch";
import type { BookItem } from "@/types/home-showcase";
import { homeFeed } from "@/lib/strings";

const RECOMMENDED_URL = "/api/home/recommended-books?limit=3";

export default function RecommendedBooksSection() {
    const { data, loading, error } = useQueuedFetch<{ books: BookItem[] }>(RECOMMENDED_URL, homeQueue);
    const books = data?.books ?? [];

    return (
        <ShowcaseCard
            title={homeFeed.defaultBookMeta}
            action={
                <Link href="/worklist" className="text-sm font-semibold text-pink-600">
                    {homeFeed.seeMore}
                </Link>
            }
        >
            <SectionBody loading={loading} error={error} hasData={data !== null} isEmpty={books.length === 0}>
                <div className="flex flex-col gap-4">
                    {books.map((book) => (
                        <Link
                            key={book.isbn ?? book.title}
                            href={bookPath(book) ?? "/worklist"}
                            className="block rounded-md border border-brand-border bg-gradient-to-r from-white to-[#fff7fb] p-3 transition duration-200 hover:border-pink-300"
                        >
                            <h4 className="m-0 font-semibold text-[#1e1220] transition hover:text-pink-600">{book.title}</h4>
                            <div className="mt-1 text-sm font-semibold text-pink-600">{book.meta}</div>
                            <p className="mt-2 text-sm text-brand-muted">{book.description}</p>
                        </Link>
                    ))}
                </div>
            </SectionBody>
        </ShowcaseCard>
    );
}
