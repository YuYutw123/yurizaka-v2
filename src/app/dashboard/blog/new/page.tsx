import ArticleComposer from "@/components/dashboard/ArticleComposer";

type DashboardBlogNewPageProps = {
    searchParams: Promise<{ redirect?: string }>;
};

export default async function DashboardBlogNewPage({ searchParams }: DashboardBlogNewPageProps) {
    const { redirect } = await searchParams;
    const redirectUrl = typeof redirect === "string" ? redirect : "/dashboard/blog";

    return (
        <div className="space-y-6">
            <div className="mb-6 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">新增文章</h1>
                <p className="mt-1 text-sm text-[#8c7382]">建立新的 Blog 文章內容。</p>
            </div>
            <ArticleComposer redirectAfterSave={redirectUrl} />
        </div>
    );
}