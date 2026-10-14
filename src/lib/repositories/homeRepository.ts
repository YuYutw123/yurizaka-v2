import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { BookItem, FeedItem, FeedPage } from "@/types/home-showcase";
import { homeFeed } from "@/lib/strings";

type BookRow = {
    id: string;
    isbn: string | null;
    title: string | null;
    author: string | null;
    publisher: string | null;
    book_types?: Array<{ types?: { name?: string } | Array<{ name?: string }> | null }> | null;
};

type ArticleRow = {
    title: string | null;
    content: string | null;
    type: string | null;
    created_at: string;
    slug: string | null;
};

const SYSTEM_CATEGORY_NAME = "系統";

function mapFeedItem(article: ArticleRow): FeedItem {
    return {
        category: article.type ?? homeFeed.defaultCategory,
        date: article.created_at.slice(0, 10),
        title: article.title ?? article.content ?? homeFeed.untitledArticle,
        slug: article.slug ?? null,
    };
}

function mapBookItem(row: BookRow): BookItem {
    const typeNames =
        row.book_types
            ?.map((bt) => (Array.isArray(bt.types) ? bt.types[0]?.name : bt.types?.name))
            .filter(Boolean) ?? [];
    const descriptionParts = [row.author, row.publisher].filter(Boolean);

    return {
        isbn: row.isbn || (row.id ? row.id.substring(0, 8).toUpperCase() : null),
        title: row.title ?? homeFeed.untitledBook,
        meta: typeNames.length > 0 ? typeNames.join("、") : homeFeed.defaultBookMeta,
        description: descriptionParts.length > 0 ? descriptionParts.join("・") : homeFeed.defaultBookDesc,
    };
}

/** 依文章類型（公告 / 資訊 / 徵稿…）分頁取得首頁動態，排除「系統」分類。 */
export async function listFeedItems(category: string, page = 1, pageSize = 4): Promise<FeedPage> {
    const supabase = getSupabaseAdmin();
    const start = (page - 1) * pageSize;

    const { data: sysCategory } = await supabase
        .from("categories")
        .select("id")
        .eq("name", SYSTEM_CATEGORY_NAME)
        .maybeSingle();

    let query = supabase
        .from("articles")
        .select("title, content, type, created_at, slug", { count: "exact" })
        .is("deleted_at", null)
        .eq("type", category);

    if (sysCategory?.id) {
        query = query.or(`category_id.is.null,category_id.neq.${sysCategory.id}`);
    }

    const { data, error, count } = await query
        .order("created_at", { ascending: false })
        .range(start, start + pageSize - 1);

    if (error) throw new Error(error.message);

    return {
        items: (data ?? []).map((row) => mapFeedItem(row as ArticleRow)),
        total: Number(count ?? 0),
    };
}

export async function getRecommendedBooks(limit = 3): Promise<BookItem[]> {
    const supabase = getSupabaseAdmin();

    const { count } = await supabase
        .from("books")
        .select("*", { count: "exact", head: true })
        .is("deleted_at", null);

    const totalBooks = count ?? 0;
    if (totalBooks === 0) return [];

    // 從隨機位移取一段（最多 100 筆）再洗牌，避免回傳相鄰的資料列
    const fetchSize = Math.min(100, totalBooks);
    const maxOffset = Math.max(0, totalBooks - fetchSize);
    const randomOffset = Math.floor(Math.random() * (maxOffset + 1));

    const { data, error } = await supabase
        .from("books")
        .select("id, isbn, title, author, publisher, book_types(types(name))")
        .is("deleted_at", null)
        .range(randomOffset, randomOffset + fetchSize - 1);

    if (error) {
        console.warn("Failed to load recommended books:", error.message);
        return [];
    }
    if (!data || data.length === 0) return [];

    const shuffled = [...data].sort(() => 0.5 - Math.random());
    return shuffled.slice(0, limit).map((row) => mapBookItem(row as BookRow));
}
