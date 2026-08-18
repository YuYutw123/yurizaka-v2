import { listArticlesPaged, type ArticleSortKey } from "@/lib/repositories/articleRepository";
import DashboardBlogManager from "@/components/dashboard/DashboardBlogManager";
import { requireAuth } from "@/server/requireAuth";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

const PAGE_SIZE = 10;
const SORT_KEYS: ArticleSortKey[] = ["date_desc", "date_asc", "title_desc", "title_asc"];

const STATUS_FILTERS = ["all", "published", "draft"] as const;

type DashboardBlogPageProps = {
    searchParams: Promise<{ page?: string; search?: string; sort?: ArticleSortKey; status?: "all" | "published" | "draft" }>;
};

export default async function DashboardBlogPage({ searchParams }: DashboardBlogPageProps) {
    const user = await requireAuth();
    const params = await searchParams;
    const currentPage = Number.isFinite(Number(params.page)) && Number(params.page) > 0 ? Math.floor(Number(params.page)) : 1;
    const search = (params.search ?? "").trim();
    const sort: ArticleSortKey = SORT_KEYS.includes(params.sort ?? "date_desc") ? (params.sort ?? "date_desc") : "date_desc";
    const status = STATUS_FILTERS.includes(params.status ?? "all") ? (params.status ?? "all") : "all";

    // writer 只能看自己的文章
    const authorId = user.role === "writer" ? user.id : undefined;

    const { items: rawItems, total: rawTotal } = await listArticlesPaged({
        page: currentPage,
        pageSize: PAGE_SIZE,
        search,
        sort,
        status,
        authorId,
    });

    // 雙重保障：即使 DB 的 author_id 欄位尚未建立導致 Supabase 忽略 eq 條件，
    // JS 層仍確保 writer 只看到 authorId 相符的文章。
    const items = authorId
        ? rawItems.filter((item) => item.authorId === authorId)
        : rawItems;
    const total = authorId ? items.length : rawTotal;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <DashboardBlogManager
            initialArticles={items}
            total={total}
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={PAGE_SIZE}
            search={search}
            sort={sort}
            status={status}
        />
    );
}