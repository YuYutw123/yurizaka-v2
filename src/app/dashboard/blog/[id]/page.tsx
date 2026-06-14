import { notFound } from "next/navigation";
import { getArticle } from "@/lib/repositories/articleRepository";
import ArticleComposer from "@/components/dashboard/ArticleComposer";
import { dashboard as dashStr } from "@/lib/strings";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

type DashboardBlogEditPageProps = {
    params: Promise<{ id: string }>;
    searchParams: Promise<{ redirect?: string }>;
};

export default async function DashboardBlogEditPage({ params, searchParams }: DashboardBlogEditPageProps) {
    const { id } = await params;
    const { redirect } = await searchParams;
    const article = await getArticle(id);
    if (!article) notFound();

    const redirectUrl = typeof redirect === "string" ? redirect : "/dashboard/blog";

    return (
        <div className="space-y-6">
            <div className="mb-6 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.blog.editArticle}</h1>
                <p className="mt-1 text-sm text-[#8c7382]">{dashStr.blog.editingPrefix(article.title)}</p>
            </div>
            <ArticleComposer article={article} redirectAfterSave={redirectUrl} />
        </div>
    );
}