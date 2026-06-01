import { toSlug } from "@/lib/slugify";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { Article, ArticleInput } from "@/types/article";

type ArticleRow = {
    id: string;
    created_at: string;
    title: string | null;
    content: string | null;
    type: string | null;
    category_id: string | null;
    slug: string | null;
    status: "draft" | "published" | string | null;
    thunbnail: string | null;
    password?: string | null;
    description?: string | null;
};

type CategoryRow = {
    id: string;
    name: string | null;
};

type ArticleTagRow = {
    article_id: string;
    tag_id: string;
};

type TagRow = {
    id: string;
    name: string | null;
};

type ListArticlesOptions = { status?: "all" | "draft" | "published" };

export type ArticleSortKey = "date_desc" | "date_asc" | "title_asc" | "title_desc";

type ArticleListOptions = {
    page?: number;
    pageSize?: number;
    search?: string;
    sort?: ArticleSortKey;
    status?: "all" | "draft" | "published";
};

// 修正對應：前端排序的 date 其實對應資料庫的 created_at
const ARTICLE_SORT_SQL: Record<ArticleSortKey, string> = {
    date_desc: "created_at DESC",
    date_asc: "created_at ASC",
    title_desc: "title DESC",
    title_asc: "title ASC",
};

async function buildCategoryMap(categoryIds: string[]) {
    const uniqueCategoryIds = Array.from(new Set(categoryIds.filter(Boolean)));
    if (uniqueCategoryIds.length === 0) return new Map<string, string>();

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from("categories").select("id, name").in("id", uniqueCategoryIds);
    if (error) throw new Error(error.message);

    return new Map(
        (data ?? []).map((row) => {
            const category = row as CategoryRow;
            return [category.id, category.name ?? ""] as const;
        })
    );
}

async function buildTagMap(articleIds: string[]) {
    const uniqueArticleIds = Array.from(new Set(articleIds.filter(Boolean)));
    if (uniqueArticleIds.length === 0) return new Map<string, string[]>();

    const supabase = getSupabaseAdmin();
    const { data: articleTagsData, error: articleTagsError } = await supabase
        .from("article_tags")
        .select("article_id, tag_id")
        .in("article_id", uniqueArticleIds);

    if (articleTagsError) {
        // If the join table or tags table doesn't exist in this environment, log and return empty map.
        // This avoids a runtime crash for deployments without tag support.
        console.warn("Failed to load article_tags:", articleTagsError.message);
        return new Map<string, string[]>();
    }

    const tagIds = Array.from(new Set((articleTagsData ?? []).map((row) => (row as ArticleTagRow).tag_id)));
    if (tagIds.length === 0) {
        return new Map<string, string[]>();
    }

    const { data: tagsData, error: tagsError } = await supabase.from("tags").select("id, name").in("id", tagIds);
    if (tagsError) {
        console.warn("Failed to load tags:", tagsError.message);
        return new Map<string, string[]>();
    }

    const tagNameById = new Map(
        (tagsData ?? []).map((row) => {
            const tag = row as TagRow;
            return [tag.id, tag.name ?? ""] as const;
        })
    );

    const tagsByArticleId = new Map<string, string[]>();
    for (const row of articleTagsData ?? []) {
        const articleTag = row as ArticleTagRow;
        const tagName = tagNameById.get(articleTag.tag_id);
        if (!tagName) continue;
        const current = tagsByArticleId.get(articleTag.article_id) ?? [];
        current.push(tagName);
        tagsByArticleId.set(articleTag.article_id, current);
    }

    return tagsByArticleId;
}

function mapArticle(row: ArticleRow, categoryName: string | null, tags: string[]): Article {
    // 防禦性處理 tags_json
    // 安全解析時間，若 created_at 異常則拿當前時間補上
    let safeDate = row.created_at;
    if (!safeDate || isNaN(new Date(safeDate).getTime())) {
        safeDate = new Date().toISOString();
    }

    return {
        id: row.id,
        slug: row.slug ?? "",
        title: row.title ?? "Untitled",
        description: row.description ?? "",
        content: row.content ?? "",
        type: row.type ?? null,
        thumbnail: row.thunbnail ?? null, // 對接資料庫的 thunbnail
        date: safeDate, // 映射 created_at 到前端的 date
        readTime: null,
        categoryId: row.category_id,
        category: categoryName,
        tags,
        status: row.status === "published" ? "published" : "draft",
        password: row.password ?? null,
    };
}

async function ensureUniqueSlug(base: string, excludeId?: string) {
    let slug = base || "post";
    let suffix = 1;
    const supabase = getSupabaseAdmin();
    while (true) {
        let q = supabase.from("articles").select("id").eq("slug", slug);
        if (excludeId) q = q.neq("id", excludeId);
        const { data, error } = await q.limit(1);
        if (error) throw new Error(error.message);
        if (!data || data.length === 0) return slug;
        slug = `${base}-${suffix++}`;
    }
}

export async function listArticles(options: ListArticlesOptions = {}): Promise<Article[]> {
    const supabase = getSupabaseAdmin();
    const status = options.status ?? "all";
    let q = supabase.from("articles").select("*");
    if (status !== "all") q = q.eq("status", status);
    const { data, error } = await q.is("deleted_at", null).order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as ArticleRow[];
    const categoryMap = await buildCategoryMap(rows.map((row) => row.category_id ?? ""));
    const tagMap = await buildTagMap(rows.map((row) => row.id));

    return rows.map((row) => mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null, tagMap.get(row.id) ?? []));
}

export async function listArticlesPaged(options: ArticleListOptions = {}) {
    const supabase = getSupabaseAdmin();

    const pageSize = Math.max(1, options.pageSize ?? 10);
    const page = Math.max(1, options.page ?? 1);
    const search = options.search?.trim();
    const sortKey = options.sort && ARTICLE_SORT_SQL[options.sort] ? options.sort : "date_desc";
    const status = options.status ?? "all";

    let listQuery = supabase.from("articles").select("*", { count: "exact" });
    let countQuery = supabase.from("articles").select("id", { count: "exact", head: true });

    if (search) {
        const pattern = `%${search}%`;
        // 目前 Schema 沒有 description 欄位了，改為唯獨搜尋 title 和 content
        const orExpr = `title.ilike.${pattern},content.ilike.${pattern}`;
        listQuery = listQuery.or(orExpr);
        countQuery = countQuery.or(orExpr);
    }

    if (status !== "all") {
        listQuery = listQuery.eq("status", status);
        countQuery = countQuery.eq("status", status);
    }

    const sortCol = sortKey.startsWith("title") ? "title" : "created_at";
    const ascending = sortKey.endsWith("_asc");

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const [{ data: rows, error: listError }, { count, error: countError }] = await Promise.all([
        listQuery.is("deleted_at", null).order(sortCol, { ascending }).range(from, to),
        countQuery,
    ]);

    if (listError) throw new Error(listError.message);
    if (countError) throw new Error(countError.message);

    const total = Number(count ?? 0);
    const typedRows = (rows ?? []) as ArticleRow[];
    const categoryMap = await buildCategoryMap(typedRows.map((row) => row.category_id ?? ""));
    const tagMap = await buildTagMap(typedRows.map((row) => row.id));

    return {
        items: typedRows.map((row) => mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null, tagMap.get(row.id) ?? [])),
        total,
    };
}

export async function listRecentArticles(limit = 4): Promise<Article[]> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("articles")
        .select("*")
        .eq("status", "published")
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(limit);
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as ArticleRow[];
    const categoryMap = await buildCategoryMap(rows.map((row) => row.category_id ?? ""));
    const tagMap = await buildTagMap(rows.map((row) => row.id));

    return rows.map((row) => mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null, tagMap.get(row.id) ?? []));
}

export type ArticleMeta = {
    id: string;
    slug: string;
    title: string;
    date: string;
    readTime: string | null;
    categoryId: string | null;
    category: string | null;
    tags: string[];
    password: string | null;
};

export async function listPublishedArticlesMeta(): Promise<ArticleMeta[]> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("articles")
        .select("id, slug, title, created_at, category_id")
        .eq("status", "published")
        .is("deleted_at", null)
        .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as Pick<ArticleRow, "id" | "slug" | "title" | "created_at" | "category_id">[];
    const categoryMap = await buildCategoryMap(rows.map((row) => row.category_id ?? ""));
    const tagMap = await buildTagMap(rows.map((row) => row.id));

    return rows.map((row) => {
        let safeDate = row.created_at;
        if (!safeDate || isNaN(new Date(safeDate).getTime())) {
            safeDate = new Date().toISOString();
        }
        return {
            id: row.id,
            slug: row.slug ?? "",
            title: row.title ?? "Untitled",
            date: safeDate,
            readTime: null,
            categoryId: row.category_id ?? null,
            category: categoryMap.get(row.category_id ?? "") ?? null,
            tags: tagMap.get(row.id) ?? [],
            password: null,
        };
    });
}

type CreateArticlePayload = ArticleInput & { slug?: string };
type UpdateArticlePayload = Partial<ArticleInput> & { slug?: string };

function getPayloadContent(input: CreateArticlePayload | UpdateArticlePayload) {
    const payload = input as CreateArticlePayload & { markdown?: string };
    return input.content ?? payload.markdown ?? null;
}

export async function createArticle(input: CreateArticlePayload) {
    const supabase = getSupabaseAdmin();

    // slug 為空時從 title 自動產生
    const rawSlug = input.slug?.trim() || (input.title ? toSlug(input.title) : "post");
    const slug = await ensureUniqueSlug(rawSlug);

    const { data, error } = await supabase
        .from("articles")
        .insert({
            slug,
            title: input.title,
            content: getPayloadContent(input),
            description: input.description ?? null,
            type: input.type ?? null,
            category_id: input.categoryId && input.categoryId.trim() !== "" ? input.categoryId : null,
            thunbnail: input.thumbnail ?? null,
            status: input.status ?? "draft",
        })
        .select("*")
        .single();
    if (error) throw new Error(error.message);

    const row = data as ArticleRow;
    const categoryMap = await buildCategoryMap([row.category_id ?? ""]);
    const tagMap = await buildTagMap([row.id]);
    return row ? mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null, tagMap.get(row.id) ?? []) : null;
}

export async function updateArticle(id: string, input: UpdateArticlePayload) {
    const supabase = getSupabaseAdmin();
    const existing = await getArticle(id);
    if (!existing) return null;

    let nextSlug = existing.slug;
    if (input.slug?.trim()) {
        nextSlug = await ensureUniqueSlug(toSlug(input.slug), id);
    } else if (input.title && input.title !== existing.title) {
        nextSlug = await ensureUniqueSlug(toSlug(input.title), id);
    }

    const updateData: Record<string, unknown> = {
        slug: nextSlug,
        status: input.status ?? existing.status,
    };

    if ("title" in input) updateData.title = input.title;
    if ("content" in input || "markdown" in (input as UpdateArticlePayload & { markdown?: string })) {
        updateData.content = getPayloadContent(input);
    }
    if ("thumbnail" in input) updateData.thunbnail = input.thumbnail ?? null;
    if ("categoryId" in input) {
        updateData.category_id = input.categoryId && input.categoryId.trim() !== "" ? input.categoryId : null;
    }
    if ("type" in input) updateData.type = input.type ?? null;
    if ("description" in input) updateData.description = input.description ?? null;

    const { data, error } = await supabase
        .from("articles")
        .update(updateData)
        .eq("id", id)
        .select("*")
        .single();

    if (error) throw new Error(error.message);
    const row = data as ArticleRow;
    const categoryMap = await buildCategoryMap([row.category_id ?? ""]);
    const tagMap = await buildTagMap([row.id]);
    return row ? mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null, tagMap.get(row.id) ?? []) : null;
}

export async function getArticle(id: string): Promise<Article | null> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from("articles").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);

    if (!data) return null;
    const row = data as ArticleRow;
    const categoryMap = await buildCategoryMap([row.category_id ?? ""]);
    const tagMap = await buildTagMap([row.id]);
    return mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null, tagMap.get(row.id) ?? []);
}

export async function getArticleBySlug(slug: string) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
        .from("articles")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .is("deleted_at", null)
        .maybeSingle();
    if (error) throw new Error(error.message);

    if (!data) return null;
    const row = data as ArticleRow;
    const categoryMap = await buildCategoryMap([row.category_id ?? ""]);
    const tagMap = await buildTagMap([row.id]);
    return mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null, tagMap.get(row.id) ?? []);
}

export async function deleteArticle(id: string): Promise<boolean> {
    const supabase = getSupabaseAdmin();
    const { error, count } = await supabase
        .from("articles")
        .delete({ count: "exact" })
        .eq("id", id);
    if (error) throw new Error(error.message);
    return (count ?? 0) > 0;
}