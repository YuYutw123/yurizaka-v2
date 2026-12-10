import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { QuizBook } from "@/lib/quiz/types";

/** Supabase 單次查詢最多回傳 1000 筆，所以要分頁讀完 */
const PAGE_SIZE = 1000;
/** 題庫要掃過所有書；快取一小段時間，避免每回答一題就重讀整張表 */
const CACHE_TTL_MS = 60_000;

type NamedRelation = { name?: string | null } | Array<{ name?: string | null }> | null | undefined;

type QuizBookRow = {
    id: string;
    isbn: string | null;
    title: string | null;
    author: string | null;
    publisher: string | null;
    publish_date: string | null;
    image_url: string | null;
    series_id: string | null;
    book_types?: Array<{ types?: NamedRelation }> | null;
    book_tags?: Array<{ tags?: NamedRelation }> | null;
};

function relationNames(relation: NamedRelation): string[] {
    const items = Array.isArray(relation) ? relation : relation ? [relation] : [];
    return items.flatMap((item) => (item.name ? [item.name] : []));
}

export function mapQuizBook(row: QuizBookRow): QuizBook | null {
    const title = row.title?.trim();
    if (!title) return null;

    const year = row.publish_date ? Number(row.publish_date.slice(0, 4)) : NaN;
    return {
        id: row.id,
        isbn: row.isbn,
        title,
        author: row.author?.trim() || null,
        publisher: row.publisher?.trim() || null,
        publishYear: Number.isInteger(year) && year > 0 ? year : null,
        types: (row.book_types ?? []).flatMap((bt) => relationNames(bt.types)),
        tags: (row.book_tags ?? []).flatMap((bt) => relationNames(bt.tags)),
        seriesId: row.series_id,
        imageUrl: row.image_url,
    };
}

async function loadQuizBooks(): Promise<QuizBook[]> {
    const books: QuizBook[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await getSupabaseAdmin()
            .from("books")
            .select("id, isbn, title, author, publisher, publish_date, image_url, series_id, book_types(types(name)), book_tags(tags(name))")
            .is("deleted_at", null)
            .order("id", { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
        if (error) throw new Error(error.message);

        for (const row of data ?? []) {
            const book = mapQuizBook(row as QuizBookRow);
            if (book) books.push(book);
        }
        if (!data || data.length < PAGE_SIZE) break;
    }
    return books;
}

let cache: { books: QuizBook[]; expiresAt: number } | null = null;

/** 取得測驗題庫（所有未刪除、有書名的作品）；結果在記憶體內快取 60 秒 */
export async function listQuizBooks(): Promise<QuizBook[]> {
    if (cache && cache.expiresAt > Date.now()) return cache.books;
    const books = await loadQuizBooks();
    cache = { books, expiresAt: Date.now() + CACHE_TTL_MS };
    return books;
}

/** 測試用：清掉快取 */
export function resetQuizBooksCache(): void {
    cache = null;
}
