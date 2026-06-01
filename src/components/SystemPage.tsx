import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { getArticleBySlug } from "@/lib/repositories/articleRepository";
import MarkdownRenderer from "@/components/posts/Markdown";
import markdownStyles from "@/styles/markdown.module.css";
import { site, systemPage as spStr } from "@/lib/strings";

type SystemPageConfig = {
    slug: string;
    title: string;
    description: string;
};

export async function generateSystemPageMetadata(cfg: SystemPageConfig): Promise<Metadata> {
    const article = await getArticleBySlug(cfg.slug);
    const title = article?.title ?? cfg.title;
    return {
        title: `${title} — ${site.name}`,
        description: cfg.description,
        openGraph: { title, description: cfg.description, type: "website" },
        alternates: { canonical: `/${cfg.slug}` },
    };
}

export async function SystemPage({ slug, fallbackTitle }: { slug: string; fallbackTitle: string }) {
    const article = await getArticleBySlug(slug);
    if (!article) notFound();

    return (
        <main className="min-h-[60vh]">
            {/* Hero */}
            <section className="relative overflow-hidden border-b border-[#f3d5e4]">
                <div className="absolute inset-0 pointer-events-none">
                    <div className="absolute -top-32 -right-32 w-[400px] h-[400px] rounded-full bg-pink-100/50 blur-3xl" />
                    <div className="absolute -bottom-16 -left-16 w-72 h-72 rounded-full bg-pink-200/30 blur-3xl" />
                </div>
                <div className="relative mx-auto max-w-3xl px-4 sm:px-8 py-12">
                    {/* Breadcrumb */}
                    <nav className="flex items-center gap-1.5 text-xs text-[#a48a99] mb-6" aria-label={spStr.breadcrumbLabel}>
                        <Link href="/" className="hover:text-pink-600 transition">{spStr.breadcrumbHome}</Link>
                        <span>/</span>
                        <span className="text-[#2d1c26]">{article.title}</span>
                    </nav>
                    <h1 className="text-3xl sm:text-4xl font-bold text-[#2d1c26] leading-tight">
                        {article.title}
                    </h1>
                    {article.date && (
                        <p className="mt-3 text-xs text-[#a48a99]">
                            {spStr.updatedAt(new Date(article.date).toLocaleDateString("zh-TW", { year: "numeric", month: "2-digit", day: "2-digit" }))}
                        </p>
                    )}
                </div>
            </section>

            {/* Content */}
            <article className="mx-auto max-w-3xl px-4 sm:px-8 py-10 bg-white mb-12">
                <div className={`${markdownStyles.markdown} prose prose-pink max-w-none`}>
                    <MarkdownRenderer content={article.content ?? ""} />
                </div>
            </article>
        </main>
    );
}
