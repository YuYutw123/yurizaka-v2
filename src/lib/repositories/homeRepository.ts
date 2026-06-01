import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { BookItem, EventItem, FeedItem, HomeShowcaseData } from "@/types/home-showcase";
import { homeFeed } from "@/lib/strings";

type BookRow = {
    id: string;
    isbn: string | null;
    title: string | null;
    author: string | null;
    publisher: string | null;
    status: string | null;
    book_types?: any[] | null;
};

type ArticleRow = {
    title: string | null;
    content: string | null;
    type: string | null;
    created_at: string;
    slug: string | null;
};

type TagRow = {
    name: string;
};

type EventRow = {
    title: string | null;
    description: string | null;
    start_time: string | null;
    end_time: string | null;
    article_id?: string | null;
    articles?: { slug: string | null } | { slug: string | null }[] | null; 
};

function mapFeedItem(article: ArticleRow): FeedItem {
    return {
        category: article.type ?? homeFeed.defaultCategory,
        date: article.created_at.slice(0, 10),
        title: article.title ?? article.content ?? homeFeed.untitledArticle,
        slug: article.slug ?? null,
    };
}

function mapBookItem(row: BookRow): BookItem {
    // 取得所有關聯的 type_names，若沒有則為空陣列
    const typeNames = row.book_types?.map(bt => {
        if (Array.isArray(bt.types)) return bt.types[0]?.name;
        return bt.types?.name;
    }).filter(Boolean) || [];
    const typeStr = typeNames.length > 0 ? typeNames.join("、") : null;
    
    const meta = typeStr || homeFeed.defaultBookMeta;
    const descriptionParts = [row.author, row.publisher].filter(Boolean);
    const description = descriptionParts.length > 0 ? descriptionParts.join("・") : homeFeed.defaultBookDesc;

    return {
        isbn: row.isbn || (row.id ? row.id.substring(0, 8).toUpperCase() : null),
        title: row.title ?? homeFeed.untitledBook,
        meta,
        description,
    };
}

function formatEventDate(value: string | null) {
    if (!value) return "";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("zh-TW", {
        month: "2-digit",
        day: "2-digit",
        weekday: "short",
    }).format(date);
}

function formatEventTime(value: string | null) {
    if (!value) return "";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return new Intl.DateTimeFormat("zh-TW", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(date);
}

function mapEventItem(row: EventRow): EventItem {
    const startTime = row.start_time;
    const endTime = row.end_time;
    const startDate = formatEventDate(startTime);
    const endDate = formatEventDate(endTime);
    const startClock = formatEventTime(startTime);
    const endClock = formatEventTime(endTime);

    let period: string = homeFeed.timeTbd;
    if (startDate && startClock && endDate && endClock) {
        period = startDate === endDate ? `${startDate} ${startClock} - ${endClock}` : `${startDate} ${startClock} → ${endDate} ${endClock}`;
    } else if (startDate && startClock) {
        period = `${startDate} ${startClock}`;
    }

    let finalSlug: string | null = null;
    if (row.articles) {
        if (Array.isArray(row.articles)) {
            finalSlug = row.articles[0]?.slug ?? null;
        } else {
            finalSlug = (row.articles as { slug: string | null }).slug ?? null;
        }
    }

    return {
        title: row.title ?? homeFeed.untitledEvent,
        description: row.description ?? homeFeed.eventDescPlaceholder,
        period,
        articleId: row.article_id ?? undefined,
        slug: finalSlug, // 使用調整後的 slug
    };
}

async function loadPopularTags(supabase: ReturnType<typeof getSupabaseAdmin>) {
    const { data: bookTagsData, error: bookTagsError } = await supabase.from("book_tags").select("tag_id");

    if (bookTagsError) {
        console.warn("Failed to load book_tags:", bookTagsError.message);
        return [];
    }

    const tagCounts = new Map<string, number>();
    for (const row of (bookTagsData ?? []) as { tag_id: string }[]) {
        const id = row.tag_id;
        if (!id) continue;
        tagCounts.set(id, (tagCounts.get(id) ?? 0) + 1);
    }

    const topTagIds = Array.from(tagCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 8)
        .map((entry) => entry[0]);

    if (topTagIds.length === 0) return [];

    const { data: tagRows, error: tagRowsError } = await supabase.from("tags").select("id, name").in("id", topTagIds);
    if (tagRowsError) {
        console.warn("Failed to load tags:", tagRowsError.message);
        return [];
    }

    const nameById = new Map((tagRows ?? []).map((row) => [row.id, row.name]));
    return topTagIds.map((id) => nameById.get(id) ?? "").filter(Boolean);
}

export async function getRecommendedBooks(limit = 3): Promise<BookItem[]> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("books")
        .select("id, isbn, title, author, publisher, status, book_types(types(name))")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(limit);
    if (error) {
        console.warn("Failed to load recommended books:", error.message);
        return [];
    }
    return (data ?? []).map((row) => mapBookItem(row as BookRow));
}

export async function getHomeShowcaseData(): Promise<HomeShowcaseData> {
    const supabase = getSupabaseAdmin();

    // 找出「系統」分類的 ID 以便排除
    const { data: sysCategory } = await supabase
        .from("categories")
        .select("id")
        .eq("name", "系統")
        .maybeSingle();
    const systemCategoryId = sysCategory?.id;

    let articlesQuery = supabase
        .from("articles")
        .select("title, content, type, created_at, slug")
        .is("deleted_at", null);

    if (systemCategoryId) {
        articlesQuery = articlesQuery.or(`category_id.is.null,category_id.neq.${systemCategoryId}`);
    }

    const [articlesResult, booksResult, eventsResult] = await Promise.all([
        articlesQuery
            .order("created_at", { ascending: false })
            .limit(8),
        supabase
            .from("books")
            .select("id, isbn, title, author, publisher, status, book_types(types(name))")
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .limit(3),
        supabase
            .from("events")
            .select("title, description, start_time, end_time, article_id, articles(slug)")
            .is("deleted_at", null)
            .order("start_time", { ascending: true })
            .limit(4),
    ]);

    const articlesError = articlesResult.error;
    const booksError = booksResult.error;
    const eventsError = eventsResult.error;

    if (articlesError) throw new Error(articlesError.message);
    if (booksError) throw new Error(booksError.message);
    if (eventsError) throw new Error(eventsError.message);

    // Ensure any event that has an article_id will have the article slug
    // available on the returned row. Supabase relation select may sometimes
    // not populate the nested articles array; here we proactively fetch slugs
    // for all article_ids present and attach them to the event rows.
    const eventsData = eventsResult.data ?? [];
    const articleIds = Array.from(new Set(eventsData.map((r) => r.article_id).filter(Boolean)));
    if (articleIds.length > 0) {
        const { data: articleRows, error: articleRowsError } = await supabase
            .from("articles")
            .select("id, slug")
            .in("id", articleIds)
            .is("deleted_at", null);

        if (!articleRowsError && articleRows) {
            const slugById = new Map((articleRows as { id: string; slug: string | null }[]).map((a) => [a.id, a.slug]));
            for (const row of eventsData) {
                if (row.article_id) {
                    const s = slugById.get(row.article_id) ?? null;
                    if (!row.articles || row.articles.length === 0) {
                        row.articles = s !== null ? [{ slug: s }] : [];
                    } else if (row.articles && row.articles.length > 0 && (row.articles[0].slug === null || row.articles[0].slug === "")) {
                        row.articles[0].slug = s ?? null;
                    }
                }
            }
        }
    }

    const tagNames = await loadPopularTags(supabase);

    return {
        feedItems: (articlesResult.data ?? []).map((row) => mapFeedItem(row as ArticleRow)),
        tags: tagNames,
        books: (booksResult.data ?? []).map((row) => mapBookItem(row as BookRow)),
        events: (eventsResult.data ?? []).map((row) => mapEventItem(row as EventRow)),
    };
}

export async function getHomeShowcasePage(page = 1, pageSize = 8, sort?: string): Promise<{ feedItems: FeedItem[]; total: number; tags: string[]; books: BookItem[]; events: EventItem[] }> {
    const supabase = getSupabaseAdmin();

    const start = (page - 1) * pageSize;
    const end = start + pageSize - 1;

    // 找出「系統」分類的 ID 以便排除
    const { data: sysCategory } = await supabase
        .from("categories")
        .select("id")
        .eq("name", "系統")
        .maybeSingle();
    const systemCategoryId = sysCategory?.id;

    let articlesQuery = supabase
        .from("articles")
        .select("title, content, type, created_at, slug", { count: "exact" })
        .is("deleted_at", null);

    if (systemCategoryId) {
        articlesQuery = articlesQuery.or(`category_id.is.null,category_id.neq.${systemCategoryId}`);
    }

    const { data: articlesData, error: articlesError, count } = await articlesQuery
        .order("created_at", { ascending: false })
        .range(start, end);

    if (articlesError) throw new Error(articlesError.message);

    const [booksResult, eventsResult] = await Promise.all([
        supabase
            .from("books")
            .select("id, isbn, title, author, publisher, status, book_types(types(name))")
            .is("deleted_at", null)
            .order("created_at", { ascending: false })
            .limit(3),
        supabase
            .from("events")
            .select("title, description, start_time, end_time, article_id, articles(slug)")
            .is("deleted_at", null)
            .order("start_time", { ascending: true })
            .limit(4),
    ]);
    if (booksResult.error) throw new Error(booksResult.error.message);
    if (eventsResult.error) throw new Error(eventsResult.error.message);

    // Ensure slugs for events on the paginated endpoint as well.
    const eventsData2 = eventsResult.data ?? [];
    const articleIds2 = Array.from(new Set(eventsData2.map((r: { article_id: string | null }) => r.article_id).filter(Boolean) as string[]));
    if (articleIds2.length > 0) {
        const { data: articleRows2, error: articleRowsError2 } = await supabase
            .from("articles")
            .select("id, slug")
            .in("id", articleIds2)
            .is("deleted_at", null);

        if (!articleRowsError2 && articleRows2) {
            const slugById2 = new Map((articleRows2 as { id: string; slug: string | null }[]).map((a) => [a.id, a.slug]));
            for (const row of eventsData2) {
                if (row.article_id) {
                    const s = slugById2.get(row.article_id) ?? null;
                    if (!row.articles || row.articles.length === 0) {
                        row.articles = s !== null ? [{ slug: s }] : [];
                    } else if (row.articles && row.articles.length > 0 && (row.articles[0].slug === null || row.articles[0].slug === "")) {
                        row.articles[0].slug = s ?? null;
                    }
                }
            }
        }
    }

    const tagNames = await loadPopularTags(supabase);

    return {
        feedItems: (articlesData ?? []).map((row) => mapFeedItem(row as ArticleRow)),
        total: Number(count ?? 0),
        tags: tagNames,
        books: (booksResult.data ?? []).map((row) => mapBookItem(row as BookRow)),
        events: (eventsResult.data ?? []).map((row) => mapEventItem(row as EventRow)),
    };
}
