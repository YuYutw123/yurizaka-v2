/* eslint-disable @typescript-eslint/no-explicit-any */
import { buildIlikeOr } from "@/lib/searchTerm";
import { isUuid } from "@/lib/storagePaths";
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
    author_id?: string | null;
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
    authorId?: string;
};

// 修正對應：前端排序的 date 其實對應資料庫的 created_at
import { ensureCategory } from "./categoryRepository";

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


function mapArticle(row: ArticleRow, categoryName: string | null): Article {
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
        thumbnail: row.thunbnail ?? null,
        date: safeDate,
        readTime: null,
        categoryId: row.category_id,
        category: categoryName,
        status: row.status === "published" ? "published" : "draft",
        password: row.password ?? null,
        authorId: row.author_id ?? null,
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

    return rows.map((row) => mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null));
}

export async function listArticlesPaged(options: ArticleListOptions = {}) {
    const supabase = getSupabaseAdmin();

    const pageSize = Math.max(1, options.pageSize ?? 10);
    const page = Math.max(1, options.page ?? 1);
    // 搜尋字詞清理後才放進篩選條件（見 lib/searchTerm.ts）；目前 Schema 沒有 description 欄位，只搜尋 title 和 content
    const searchFilter = buildIlikeOr(["title", "content"], options.search);
    const sortKey = options.sort && ARTICLE_SORT_SQL[options.sort] ? options.sort : "date_desc";
    const status = options.status ?? "all";

    let listQuery = supabase.from("articles").select("*", { count: "exact" });
    let countQuery = supabase.from("articles").select("id", { count: "exact", head: true });

    if (searchFilter) {
        listQuery = listQuery.or(searchFilter);
        countQuery = countQuery.or(searchFilter);
    }

    if (status !== "all") {
        listQuery = listQuery.eq("status", status);
        countQuery = countQuery.eq("status", status);
    }

    const sortCol = sortKey.startsWith("title") ? "title" : "created_at";
    const ascending = sortKey.endsWith("_asc");

    // writer 角色只能看自己的文章（author_id 為 null 的文章也不顯示）
    if (options.authorId) {
        listQuery = listQuery.eq("author_id", options.authorId).not("author_id", "is", null);
        countQuery = countQuery.eq("author_id", options.authorId).not("author_id", "is", null);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const [{ data: rows, error: listError }, { count, error: countError }] = await Promise.all([
        listQuery.is("deleted_at", null).order(sortCol, { ascending }).order("id", { ascending }).range(from, to),
        countQuery.is("deleted_at", null),
    ]);

    if (listError) throw new Error(listError.message);
    if (countError) throw new Error(countError.message);

    const total = Number(count ?? 0);
    const typedRows = (rows ?? []) as ArticleRow[];
    const categoryMap = await buildCategoryMap(typedRows.map((row) => row.category_id ?? ""));

    return {
        items: typedRows.map((row) => mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null)),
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

    return rows.map((row) => mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null));
}

export type ArticleMeta = {
    id: string;
    slug: string;
    title: string;
    date: string;
    readTime: string | null;
    categoryId: string | null;
    category: string | null;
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
            password: null,
        };
    });
}


/** id：前端預先產生的文章 id（讓新文章上傳的圖片直接放進 articles/{id}/） */
type CreateArticlePayload = ArticleInput & { id?: string; slug?: string; categoryName?: string };
type UpdateArticlePayload = Partial<ArticleInput> & { slug?: string; categoryName?: string };

function getPayloadContent(input: CreateArticlePayload | UpdateArticlePayload) {
    const payload = input as CreateArticlePayload & { markdown?: string };
    return input.content ?? payload.markdown ?? null;
}

export async function createArticle(input: CreateArticlePayload) {
    const supabase = getSupabaseAdmin();

    // slug 為空時從 title 自動產生
    const rawSlug = input.slug?.trim() || (input.title ? toSlug(input.title) : "post");
    const slug = await ensureUniqueSlug(rawSlug);

    let categoryId = input.categoryId && input.categoryId.trim() !== "" ? input.categoryId : null;
    if (!categoryId && input.categoryName && input.categoryName.trim() !== "") {
        categoryId = await ensureCategory(input.categoryName.trim());
    }

    const { data, error } = await supabase
        .from("articles")
        .insert({
            ...(isUuid(input.id) ? { id: input.id } : {}),
            slug,
            title: input.title,
            content: getPayloadContent(input),
            description: input.description ?? null,
            type: input.type ?? null,
            category_id: categoryId,
            thunbnail: input.thumbnail ?? null,
            status: input.status ?? "draft",
            author_id: (input as CreateArticlePayload & { author_id?: string }).author_id ?? null,
        })
        .select("*")
        .single();
    if (error) throw new Error(error.message);

    const row = data as ArticleRow;
    
    const categoryMap = await buildCategoryMap([row.category_id ?? ""]);
    return row ? mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null) : null;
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

    const updateData: any = {
        slug: nextSlug,
        status: input.status ?? existing.status,
    };

    if ("title" in input) updateData.title = input.title;
    if ("content" in input || "markdown" in (input as UpdateArticlePayload & { markdown?: string })) {
        updateData.content = getPayloadContent(input);
    }
    if ("thumbnail" in input) updateData.thunbnail = input.thumbnail ?? null;

    if ("categoryId" in input || "categoryName" in input) {
        let categoryId = input.categoryId && input.categoryId.trim() !== "" ? input.categoryId : null;
        if (!categoryId && input.categoryName && input.categoryName.trim() !== "") {
            categoryId = await ensureCategory(input.categoryName.trim());
        }
        updateData.category_id = categoryId;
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
    return row ? mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null) : null;
}

export async function getArticle(id: string): Promise<Article | null> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from("articles").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);

    if (!data) return null;
    const row = data as ArticleRow;
    const categoryMap = await buildCategoryMap([row.category_id ?? ""]);
    return mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null);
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
    return mapArticle(row, categoryMap.get(row.category_id ?? "") ?? null);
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