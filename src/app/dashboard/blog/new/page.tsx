import ArticleComposer from "@/components/dashboard/ArticleComposer";
import { dashboard as dashStr } from "@/lib/strings";

type DashboardBlogNewPageProps = {
    searchParams: Promise<{ redirect?: string }>;
};

export default async function DashboardBlogNewPage({ searchParams }: DashboardBlogNewPageProps) {
    const { redirect } = await searchParams;
    const redirectUrl = typeof redirect === "string" ? redirect : "/dashboard/blog";

    return (
        <div className="space-y-6">
            <div className="mb-6 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.blog.newArticleTitle}</h1>
                <p className="mt-1 text-sm text-[#8c7382]">{dashStr.blog.newArticleDesc}</p>
            </div>
            <ArticleComposer redirectAfterSave={redirectUrl} />
        </div>
    );
}