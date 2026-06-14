import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import BookRatingsSection from "@/components/books/BookRatingsSection";
import BookmarkButton from "@/components/books/BookmarkButton";
import { books as booksStr, systemPage as spStr, nav as navStr } from "@/lib/strings";

import { formatDate } from "@/lib/utils";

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
    book_types?: any[] | null;
    related_links: string[] | null;
    rating_avg: number | null;
    rating_count: number | null;
    description: string | null;
    series_name: string | null;
    series_order: string | null;
    book_relations: {
        relation_type: string;
        target_book: { id: string; title: string; isbn: string; image_url: string; };
    }[];
};

type PageProps = {
    params: Promise<{ isbn: string }>;
};

async function fetchBook(isbnOrToken: string): Promise<BookRow | null> {
    const supabase = getSupabaseAdmin();
    const isToken = /^[0-9a-fA-F]{8}$/.test(isbnOrToken);

    let query = supabase
        .from("books")
        .select("id, title, alt_titles, author, publisher, publish_date, publish_place, language, edition, binding, rating, isbn, image_url, status, book_types(types(id, name)), related_links, rating_avg, rating_count, description, series_name, series_order, book_relations!source_book_id(relation_type, target_book:books!target_book_id(id, title, isbn, image_url))")
        .is("deleted_at", null);

    if (isToken) {
        query = query
            .gte("id", `${isbnOrToken}-0000-0000-0000-000000000000`)
            .lte("id", `${isbnOrToken}-ffff-ffff-ffff-ffffffffffff`);
    } else {
        query = query.eq("isbn", isbnOrToken);
    }

    const { data, error } = await query.maybeSingle();
    if (error) {
        console.error("fetchBook error:", error.message || error);
        return null;
    }
    return (data as any as BookRow | null);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { isbn } = await params;
    const book = await fetchBook(isbn);
    if (!book) return { title: booksStr.bookNotFound };

    const title = book.title ?? booksStr.unknownTitle;
    const parts = [
        book.author && `${booksStr.author}：${book.author}`,
        book.publisher && `${booksStr.publisher}：${book.publisher}`,
        book.edition && book.edition,
    ].filter(Boolean);
    const description = book.description
        ? (book.description.length > 150 ? `${book.description.slice(0, 150)}...` : book.description)
        : (parts.length
            ? booksStr.metaDesc(title, parts as string[])
            : booksStr.metaDesc(title, parts as string[]));

    return {
        title: booksStr.metaTitle(title),
        description,
        openGraph: {
            title,
            description,
            type: "book",
            ...(book.image_url ? { images: [{ url: book.image_url, width: 400, alt: title }] } : {}),
            siteName: booksStr.siteName,
        },
        twitter: {
            card: "summary",
            title,
            description,
            ...(book.image_url ? { images: [book.image_url] } : {}),
        },
        alternates: {
            canonical: `/books/${isbn}`,
        },
    };
}

export default async function BookDetailPage({ params }: PageProps) {
    const { isbn } = await params;
    const book = await fetchBook(isbn);

    if (!book) {
        notFound();
    }

    const typeNames = book.book_types?.map(bt => {
        if (!bt) return null;
        if (Array.isArray(bt.types)) return bt.types[0]?.name;
        return bt.types?.name;
    }).filter(Boolean) || [];

    // JSON-LD 結構化資料
    const jsonLd = {
        "@context": "https://schema.org",
        "@type": "Book",
        name: book.title,
        ...(book.isbn && book.isbn.length >= 10 ? { isbn: book.isbn } : {}),
        ...(book.description ? { description: book.description } : {}),
        ...(book.author ? { author: { "@type": "Person", name: book.author } } : {}),
        ...(book.publisher ? { publisher: { "@type": "Organization", name: book.publisher } } : {}),
        ...(book.publish_date ? { datePublished: book.publish_date } : {}),
        ...(book.image_url ? { image: book.image_url } : {}),
        ...(book.language ? { inLanguage: book.language } : {}),
        url: `https://yurizaka.com/books/${isbn}`,
    };

    return (
        <main className="min-h-screen bg-white md:bg-[#f7eef4] px-4 md:px-6 py-12 md:px-24">
            <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
            <div className="mx-auto w-full max-w-5xl">
                <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                    <nav className="text-sm text-[#6b5462]" aria-label="Breadcrumb">
                        <ol className="flex flex-wrap items-center gap-2">
                            <li>
                                <Link href="/" className="text-pink-600 hover:text-pink-700">
                                    {spStr.breadcrumbHome}
                                </Link>
                            </li>
                            <li className="text-[#b86a94]">/</li>
                            <li>
                                <Link href="/worklist" className="text-pink-600 hover:text-pink-700">
                                    {navStr.items.worklist}
                                </Link>
                            </li>
                            <li className="text-[#b86a94]">/</li>
                            <li className="truncate text-[#1e1220]">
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
                                alt={book.title ?? "book cover"}
                                className="w-full rounded-xl border border-[#f3d5e4] object-cover"
                            />
                        ) : (
                            <div className="flex h-64 items-center justify-center rounded-xl border border-[#f3d5e4] bg-[#fcecf6] text-sm text-[#b86a94]">
                                {booksStr.noCover}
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
                            <div>
                                <h1 className="text-2xl font-semibold text-[#1e1220]">
                                    {book.title ?? booksStr.unnamedBook}
                                </h1>
                                {book.alt_titles && book.alt_titles.length > 0 && (
                                    <p className="mt-1 text-sm text-[#6b5462]">
                                        {booksStr.aliasPrefix}：{book.alt_titles.join(" / ")}
                                    </p>
                                )}
                                {/* 推薦率與評價數 */}
                                <div className="mt-2.5 flex items-center gap-2 text-sm text-[#6b5462]">
                                    {book.rating_count && book.rating_count > 0 ? (
                                        <span>{booksStr.recommendCount(book.rating_count)}</span>
                                    ) : (
                                        <span></span>
                                    )}
                                </div>
                            </div>
                            <div className="shrink-0">
                                <BookmarkButton bookId={book.id} />
                            </div>
                        </div>

                        <div className="grid gap-3 text-sm text-[#6b5462] sm:grid-cols-2">
                            <div>{booksStr.author}：{book.author ?? booksStr.unknownData}</div>
                            <div>{booksStr.publisher}：{book.publisher ?? booksStr.unknownData}</div>
                            <div>{booksStr.publishDate}：{book.publish_date ? formatDate(book.publish_date) : booksStr.unknownData}</div>
                            {book.publish_place && <div>{booksStr.publishPlace}：{book.publish_place}</div>}
                            {book.edition && <div>{booksStr.edition}：{book.edition}</div>}
                            {book.binding && <div>{booksStr.binding}：{book.binding}</div>}
                            {book.rating && <div>{booksStr.rating}：{book.rating}</div>}
                            {book.series_name && <div>{booksStr.seriesName}：{book.series_name} {book.series_order && `(${book.series_order})`}</div>}
                            <div>ISBN：{book.isbn && book.isbn.length >= 10 ? book.isbn : "—"}</div>
                            {book.book_relations && book.book_relations.length > 0 && (
                                <div className="sm:col-span-2 pt-2 border-t border-pink-50">
                                    <div className="font-medium text-[#2d1c26] mb-2">{booksStr.bookRelations}：</div>
                                    <div className="flex flex-col gap-2">
                                        {book.book_relations.map((rel, idx) => {
                                            if (!rel.target_book) return null;
                                            const typeLabel = booksStr.relationTypes[rel.relation_type as keyof typeof booksStr.relationTypes] || rel.relation_type;
                                            return (
                                                <Link href={`/books/${rel.target_book.isbn}`} key={idx} className="flex items-center gap-3 p-2 rounded-lg hover:bg-pink-50 transition border border-transparent hover:border-pink-100">
                                                    {rel.target_book.image_url ? (
                                                        <img src={rel.target_book.image_url} alt={rel.target_book.title} className="w-8 h-12 object-cover rounded shadow-sm" />
                                                    ) : (
                                                        <div className="w-8 h-12 bg-pink-100 rounded flex items-center justify-center text-xs text-pink-300">無</div>
                                                    )}
                                                    <div className="flex flex-col">
                                                        <span className="text-xs text-pink-500 font-medium">{typeLabel}</span>
                                                        <span className="text-sm font-semibold text-[#2d1c26] hover:text-pink-600 line-clamp-1">{rel.target_book.title}</span>
                                                    </div>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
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

                <BookRatingsSection bookId={book.id} />
            </div>
        </main>
    );
}
