import { listArticlesPaged, type ArticleSortKey } from "@/lib/repositories/articleRepository";
import DashboardBlogManager from "@/components/dashboard/DashboardBlogManager";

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
    const params = await searchParams;
    const currentPage = Number.isFinite(Number(params.page)) && Number(params.page) > 0 ? Math.floor(Number(params.page)) : 1;
    const search = (params.search ?? "").trim();
    const sort: ArticleSortKey = SORT_KEYS.includes(params.sort ?? "date_desc") ? (params.sort ?? "date_desc") : "date_desc";
    const status = STATUS_FILTERS.includes(params.status ?? "all") ? (params.status ?? "all") : "all";

    const { items, total } = await listArticlesPaged({
        page: currentPage,
        pageSize: PAGE_SIZE,
        search,
        sort,
        status,
    });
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