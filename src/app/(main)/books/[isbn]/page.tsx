import { cache } from "react";
import { notFound, permanentRedirect } from "next/navigation";
import { NO_INDEX, absoluteUrl, breadcrumbJsonLd, buildMetadata, plainTextExcerpt } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import BookRatingsSection from "@/components/books/BookRatingsSection";
import BookmarkButton from "@/components/books/BookmarkButton";
import BookSeriesSection, { type SeriesBook } from "@/components/books/BookSeriesSection";
import { books as booksStr, systemPage as spStr, nav as navStr } from "@/lib/strings";

import { formatDate } from "@/lib/utils";
import { bookPath, bookSlug, normalizeIsbn } from "@/lib/bookUrl";

type BookTypeItem = {
    types: {
        id: string;
        name: string;
    } | {
        id: string;
        name: string;
    }[] | null;
};

type BookRow = {
    id: string;
    title: string | null;
    alt_titles: string[] | null;
    author: string | null;
    publisher: string | null;
    publish_date: string | null;
    publish_place: string | null;
    language: string | null;
    edition: string | null;
    binding: string | null;
    rating: string | null;
    isbn: string | null;
    image_url: string | null;
    status: string | null;
    book_types?: BookTypeItem[] | null;
    related_links: string[] | null;
    rating_avg: number | null;
    rating_count: number | null;
    description: string | null;
    comment: string | null;
    series_name: string | null;
    series_comment: string | null;
};

type PageProps = {
    params: Promise<{ isbn: string }>;
};

/** generateMetadata 與頁面共用同一次查詢（同一個請求內只查一次） */
const fetchBook = cache(async (isbnOrToken: string): Promise<BookRow | null> => {
    const supabase = getSupabaseAdmin();
    const isToken = /^[0-9a-fA-F]{8}$/.test(isbnOrToken);

    let query = supabase
        .from("books")
        .select("id, title, alt_titles, author, publisher, publish_date, publish_place, language, edition, binding, rating, isbn, image_url, status, book_types(types(id, name)), related_links, rating_avg, rating_count, description, comment, series_name, series_comment")
        .is("deleted_at", null);

    if (isToken) {
        query = query
            .gte("id", `${isbnOrToken}-0000-0000-0000-000000000000`)
            .lte("id", `${isbnOrToken}-ffff-ffff-ffff-ffffffffffff`);
    } else {
        // 網址上的 ISBN 可能帶連字號；資料庫存的是不含連字號的寫法
        query = query.eq("isbn", normalizeIsbn(isbnOrToken) ?? isbnOrToken);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
        console.error("fetchBook error:", error.message || error);
        return null;
    }
    return (data as unknown as BookRow | null);
});

function typeNamesOf(book: BookRow): string[] {
    return (book.book_types ?? [])
        .map((bt) => {
            if (!bt) return null;
            if (Array.isArray(bt.types)) return bt.types[0]?.name;
            return (bt.types as { name?: string } | null)?.name;
        })
        .filter((name): name is string => Boolean(name));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { isbn } = await params;
    const book = await fetchBook(isbn);
    if (!book) return { title: booksStr.bookNotFound, robots: NO_INDEX };

    const title = book.title ?? booksStr.unknownTitle;
    const isbnValue = normalizeIsbn(book.isbn);
    // 作者、出版社、ISBN 放在描述最前面：搜尋 ISBN 或作者時，摘要直接顯示這些資訊
    const parts = [
        book.author && `${booksStr.author}：${book.author}`,
        book.publisher && `${booksStr.publisher}：${book.publisher}`,
        book.edition,
        isbnValue && `ISBN：${isbnValue}`,
    ].filter((part): part is string => Boolean(part));
    const description = booksStr.metaDesc(title, parts, plainTextExcerpt(book.description, 90));

    return buildMetadata({
        title: booksStr.metaTitle(title, book.author),
        description,
        path: bookPath(book) ?? `/books/${isbn}`,
        type: "book",
        images: book.image_url ? [{ url: book.image_url, alt: title }] : undefined,
    });
}

export default async function BookDetailPage({ params }: PageProps) {
    const { isbn } = await params;
    const book = await fetchBook(isbn);
    const supabase = getSupabaseAdmin();

    if (!book) {
        notFound();
    }

    // 同一本書只保留一個網址（小寫 ID、有 ISBN 卻用 ID 等寫法都轉到正式網址）
    const canonicalSlug = bookSlug(book);
    if (canonicalSlug && isbn !== canonicalSlug) permanentRedirect(`/books/${canonicalSlug}`);
    const canonicalPath = `/books/${canonicalSlug}`;
    const isbnValue = normalizeIsbn(book.isbn);

    const cookieStore = await cookies();
    const isLoggedIn = !!cookieStore.get("token")?.value;

    let seriesBooks: SeriesBook[] = [];
    if (book.series_name) {
        const { data } = await supabase
            .from("books")
            .select("id, title, isbn, image_url, series_comment, author, publisher, publish_date, edition, binding")
            .eq("series_name", book.series_name)
            .neq("id", book.id)
            .is("deleted_at", null)
            // 依出版日排列（同系列的集數順序）；沒有出版日的排最後，再依書名
            .order("publish_date", { ascending: true, nullsFirst: false })
            .order("title", { ascending: true });
        if (data) seriesBooks = data;
    }

    const typeNames = typeNamesOf(book);

    // JSON-LD 結構化資料（只放頁面上看得到的資訊）
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Book",
        "@id": `${absoluteUrl(canonicalPath)}#book`,
        url: absoluteUrl(canonicalPath),
        name: book.title ?? booksStr.unnamedBook,
        ...(book.alt_titles && book.alt_titles.length > 0 ? { alternateName: book.alt_titles } : {}),
        ...(isbnValue ? { isbn: isbnValue } : {}),
        ...(book.description ? { description: book.description } : {}),
        ...(book.author ? { author: { "@type": "Person", name: book.author } } : {}),
        ...(book.publisher ? { publisher: { "@type": "Organization", name: book.publisher } } : {}),
        ...(book.publish_date ? { datePublished: book.publish_date } : {}),
        ...(book.edition ? { bookEdition: book.edition } : {}),
        ...(book.image_url ? { image: book.image_url } : {}),
        ...(book.language ? { inLanguage: book.language } : {}),
        ...(typeNames.length > 0 ? { genre: typeNames } : {}),
        ...(book.series_name ? { isPartOf: { "@type": "BookSeries", name: book.series_name } } : {}),
    };
    const breadcrumb = breadcrumbJsonLd([
        { name: spStr.breadcrumbHome, path: "/" },
        { name: navStr.items.worklist, path: "/worklist" },
        { name: book.title ?? booksStr.unnamedBook, path: canonicalPath },
    ]);

    return (
        <main className="bg-white md:bg-[#f7eef4] px-4 md:px-6 py-12 md:px-24  min-h-[80vh]">
            <JsonLd data={[jsonLd, breadcrumb]} />
            <div className="mx-auto w-full max-w-5xl space-y-6">
                <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4 min-w-0">
                    <nav className="text-sm text-[#6b5462] flex-1 min-w-0 w-full" aria-label="Breadcrumb">
                        <ol className="flex flex-wrap items-center gap-2 min-w-0">
                            <li className="shrink-0">
                                <Link href="/" className="text-pink-600 hover:text-pink-700">
                                    {spStr.breadcrumbHome}
                                </Link>
                            </li>
                            <li className="text-[#b86a94] shrink-0">/</li>
                            <li className="shrink-0">
                                <Link href="/worklist" className="text-pink-600 hover:text-pink-700">
                                    {navStr.items.worklist}
                                </Link>
                            </li>
                            <li className="text-[#b86a94] shrink-0">/</li>
                            <li className="text-[#1e1220] min-w-0 flex-1 truncate max-w-full">
                                {book.title ?? booksStr.unnamedBook}
                            </li>
                        </ol>
                    </nav>
                    {typeNames.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {typeNames.map((name, idx) => (
                                <span key={idx} className="rounded-full bg-[#fce8f2] px-3 py-1 text-xs font-semibold text-[#d63a7a]">
                                    {name}
                                </span>
                            ))}
                        </div>
                    )}
                </div>

                <section className="grid gap-8 rounded-2xl md:border md:border-[#f3d5e4] bg-white p-6 md:shadow-sm md:grid-cols-[240px_1fr]">
                    <div className="flex flex-col gap-4">
                        {book.image_url ? (
                            <img
                                src={book.image_url}
                                // 封面通常是手機版的最大元素（LCP），優先下載
                                fetchPriority="high"
                                alt={booksStr.coverAlt(book.title ?? booksStr.unnamedBook)}
                                className="w-full rounded-xl border border-[#f3d5e4] object-cover"
                            />
                        ) : (
                            <div className="h-64">
                                <BookCoverPlaceholder size="lg" className="rounded-xl" />
                            </div>
                        )}
                        {/* {book.status && (
                            <div className="rounded-lg border border-[#f3d5e4] bg-[#fff7fb] px-3 py-2 text-xs text-[#b86a94]">
                                {book.status}
                            </div>
                        )} */}
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-start justify-between gap-4">
                            <div className="flex-1 min-w-0">
                                <h1 className="text-2xl font-semibold text-[#1e1220] break-words">
                                    {book.title ?? booksStr.unnamedBook}
                                </h1>
                                {book.alt_titles && book.alt_titles.length > 0 && (
                                    <p className="mt-1 text-sm text-[#6b5462] break-words">
                                        {booksStr.aliasPrefix}：{book.alt_titles.join(" / ")}
                                    </p>
                                )}
                            </div>
                            <div className="shrink-0">
                                <BookmarkButton bookId={book.id} isLoggedIn={isLoggedIn} />
                            </div>
                        </div>

                        <div className="grid gap-3 text-sm text-[#6b5462] sm:grid-cols-2 break-words">
                            <div className="break-words">{booksStr.author}：{book.author ?? booksStr.unknownData}</div>
                            <div className="break-words">{booksStr.publisher}：{book.publisher ?? booksStr.unknownData}</div>
                            <div className="break-words">{booksStr.publishDate}：{book.publish_date ? formatDate(book.publish_date) : booksStr.unknownData}</div>
                            {book.publish_place && <div className="break-words">{booksStr.publishPlace}：{book.publish_place}</div>}
                            {book.edition && <div className="break-words">{booksStr.edition}：{book.edition}</div>}
                            {book.binding && <div className="break-words">{booksStr.binding}：{book.binding}</div>}
                            {book.rating && <div className="break-words">{booksStr.rating}：{book.rating}</div>}
                            {book.status && <div className="break-words">{booksStr.status}：{book.status}</div>}
                            <div className="break-words">ISBN：{isbnValue ?? "—"}</div>
                        </div>

                        {book.description && (
                            <div className="border-t border-[#f3d5e4]/60 pt-4">
                                <h2 className="text-sm font-semibold text-[#1e1220]">
                                    {booksStr.descriptionTitle}
                                </h2>
                                <p className="mt-2 text-sm text-[#6b5462] leading-relaxed whitespace-pre-wrap">
                                    {book.description}
                                </p>
                            </div>
                        )}

                        {book.comment && (
                            <div className="border-t border-[#f3d5e4]/60 pt-4">
                                <h2 className="text-sm font-semibold text-[#1e1220]">
                                    {booksStr.commentTitle}
                                </h2>
                                <p className="mt-2 text-sm text-[#6b5462] leading-relaxed whitespace-pre-wrap">
                                    {book.comment}
                                </p>
                            </div>
                        )}

                        {book.related_links && book.related_links.length > 0 && (
                            <div>
                                <p className="text-sm font-semibold text-[#1e1220]">{booksStr.relatedLinks}</p>
                                <ul className="mt-2 space-y-1 text-sm">
                                    {book.related_links.map((link) => (
                                        <li key={link}>
                                            <a
                                                href={link}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-pink-600 hover:text-pink-700"
                                            >
                                                {link}
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>
                </section>

                <BookSeriesSection
                    seriesBooks={seriesBooks}
                />

                {/* <BookRatingsSection bookId={book.id} /> */}
            </div>
        </main>
    );
}
