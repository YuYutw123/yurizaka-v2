import { notFound } from "next/navigation";
import { bookPath } from "@/lib/bookUrl";
import { formatDate } from "@/lib/utils";
import Link from "next/link";
import { getArticleBySlug, listPublishedArticlesMeta } from "@/lib/repositories/articleRepository";
import { getRecommendedBooks } from "@/lib/repositories/homeRepository";
import type { BookItem } from "@/types/home-showcase";
import PasswordForm from "@/components/posts/PasswordForm";
import { cookies } from "next/headers";
import markdownStyles from "@/styles/markdown.module.css";
import admonitionStyles from "@/styles/admonition.module.css";
import TocContainer from "@/components/posts/TocContainer";
import MarkdownRenderer from "@/components/posts/Markdown";
import PostHero from "@/components/posts/PostHero";
import RouteLoadingOverlay from "@/components/utils/RouteLoadingOverlay";
import RouteLoadingViewport from "@/components/utils/RouteLoadingViewport";
import Comments from "@/components/posts/Comment";
import { posts, seo as seoStr, systemPage } from "@/lib/strings";
import type { Metadata } from "next";
import { NO_INDEX, articleJsonLd, breadcrumbJsonLd, buildMetadata, plainTextExcerpt } from "@/lib/seo";
import JsonLd from "@/components/seo/JsonLd";

type PostPageProps = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
    const { slug } = await params;
    const article = await getArticleBySlug(slug);
    if (!article) return { robots: NO_INDEX };

    // 受密碼保護的文章不可從內文擷取摘要（會在搜尋結果與分享預覽中洩漏內容），也不收錄
    const isProtected = Boolean(article.password);
    const description = isProtected
        ? seoStr.protectedPostDesc
        : article.description?.trim() || plainTextExcerpt(article.content) || article.title;

    return buildMetadata({
        title: article.title,
        description,
        path: `/posts/${slug}`,
        type: "article",
        images: article.thumbnail ? [{ url: article.thumbnail, alt: article.title }] : undefined,
        publishedTime: article.date,
        noIndex: isProtected,
    });
}

export default async function PostPage({ params }: PostPageProps) {
    const { slug } = await params;
    const article = await getArticleBySlug(slug);
    if (!article) notFound();

    const formattedDate = formatDate(article.date);
    const hasThumbnail = Boolean(article.thumbnail);
    const topSpacing = hasThumbnail ? "mt-[200px] md:mt-[38vh]" : "mt-4 md:mt-8";

    // 密碼檢查（僅 SSR，簡單 cookie 實作）
    const cookieStore = await cookies();
    let unlocked = true;
    if (article.password) {
        const cookieKey = `post-unlock-${article.id}`;
        const cookieVal = cookieStore.get(cookieKey)?.value;
        unlocked = cookieVal === article.password;
    }

    const canRead = !article.password || unlocked;

    const [recommended, recommendedBooks] = await Promise.all([
        canRead
            ? (async () => {
                  const meta = await listPublishedArticlesMeta();
                  const candidates = meta.filter((item) => item.id !== article.id && !item.password);

                  const normalize = (value: string) => value.trim().toLowerCase();
                  const currentCategory = article.categoryId?.trim() ? normalize(article.categoryId) : null;

                  const scored = candidates
                      .map((item) => {
                          const categoryMatch =
                              currentCategory && item.categoryId?.trim()
                                  ? normalize(item.categoryId) === currentCategory
                                  : false;
                          const score = categoryMatch ? 3 : 0;
                          return { item, score };
                      })
                      .filter(({ score }) => score > 0)
                      .sort((a, b) => {
                          if (b.score !== a.score) return b.score - a.score;
                          return new Date(b.item.date).getTime() - new Date(a.item.date).getTime();
                      })
                      .map(({ item }) => item);

                  const selected: typeof candidates = [];
                  for (const item of scored) {
                      if (selected.length >= 3) break;
                      selected.push(item);
                  }

                  if (selected.length < 3) {
                      const fallback = candidates
                          .slice()
                          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                      for (const item of fallback) {
                          if (selected.length >= 3) break;
                          if (selected.some((s) => s.id === item.id)) continue;
                          selected.push(item);
                      }
                  }

                  return selected;
              })()
            : Promise.resolve([]),
        getRecommendedBooks(3),
    ]);

    const postPath = `/posts/${slug}`;
    const structuredData = [
        breadcrumbJsonLd([
            { name: systemPage.breadcrumbHome, path: "/" },
            { name: article.title, path: postPath },
        ]),
        // 受密碼保護的文章不輸出內容摘要
        ...(article.password
            ? []
            : [
                  articleJsonLd({
                      title: article.title,
                      description: article.description?.trim() || plainTextExcerpt(article.content),
                      path: postPath,
                      image: article.thumbnail,
                      datePublished: article.date,
                      section: article.category ?? article.type,
                  }),
              ]),
    ];

    return (
        <div>
            <JsonLd data={structuredData} />
            <PostHero imageUrl={article.thumbnail ?? "https://yuyutw123.com/Gallery/image.jpg"} />
            <div className={`relative min-h-screen mb-12 px-2 sm:px-6 lg:px-18 md:pb-12 md:pt-2 text-gray-900 ${topSpacing}`}>
                <RouteLoadingViewport>
                    <RouteLoadingOverlay matchTarget={{ startsWith: ["/posts/"] }}>
                        <div className="mx-auto w-full max-w-6xl">
                            <div className="flex w-full gap-0 lg:gap-10">

                                {/* ── 主文章 ── */}
                                <main className="flex-1 min-w-0 p-4">
                                    <article className="mx-auto w-full max-w-3xl overflow-hidden lg:mx-0">
                                        <header className="space-y-3 mb-8">
                                            <nav className="text-xs text-[#6b5462]" aria-label="Breadcrumb">
                                                <ol className="flex flex-wrap items-center gap-2">
                                                    <li>
                                                        <Link href="/" className="text-pink-600 hover:text-pink-700">
                                                            {systemPage.breadcrumbHome}
                                                        </Link>
                                                    </li>
                                                    <li className="text-[#b86a94]">/</li>
                                                    <li className="truncate text-[#1e1220]">
                                                        {article.title}
                                                    </li>
                                                </ol>
                                            </nav>
                                            <div className="flex min-h-8 items-center">
                                                <h1 className="text-3xl font-semibold text-gray-900 pb-1">{article.title}</h1>
                                            </div>
                                            <p className="text-xs uppercase text-gray-500">{article.type ?? posts.defaultType}</p>
                                            <div className="flex text-gray-500">
                                                <span>{formattedDate}</span>
                                            </div>

                                        </header>
                                        {article.password && !unlocked ? (
                                            <PasswordForm slug={article.slug} />
                                        ) : (
                                            <>
                                                <div
                                                    className={`markdown ${markdownStyles.markdown} ${admonitionStyles.admonitionWrapper} prose prose-pink max-w-none`}
                                                >
                                                    <MarkdownRenderer content={article.content} />
                                                </div>
                                                {/* <Comments articleId={article.id} /> */}
                                            </>
                                        )}
                                    </article>
                                </main>

                                {/* ── 右側 Aside（TOC + 推薦書籍）── */}
                                {canRead && (
                                    <aside className="w-0 shrink-0 lg:w-[260px]">
                                        <div className="lg:sticky lg:top-20">
                                            {/* TOC */}
                                            <TocContainer content={article.content} />

                                            {/* 推薦書籍 */}
                                            {recommendedBooks.length > 0 && (
                                                <div className="hidden lg:block mt-5">
                                                    <div className="rounded-lg border border-[#f3d5e4] bg-white p-4 shadow-sm">
                                                        <div className="flex items-center justify-between mb-3">
                                                            <h3 className="text-base font-semibold text-[#1e1220]">{posts.recommendedBooks}</h3>
                                                            <Link href="/worklist" className="text-pink-600 font-semibold text-xs">
                                                                {posts.viewMore}
                                                            </Link>
                                                        </div>
                                                        <div className="flex flex-col gap-3">
                                                            {recommendedBooks.map((book: BookItem) => (
                                                                <Link
                                                                    key={book.title}
                                                                    href={bookPath(book) ?? "/worklist"}
                                                                    className="block rounded-md border border-[#f3d5e4] p-3 bg-gradient-to-r from-white to-[#fff7fb] hover:border-pink-300 transition duration-200"
                                                                >
                                                                    <h4 className="m-0 text-sm text-[#1e1220] font-semibold hover:text-pink-600 transition leading-snug">
                                                                        {book.title}
                                                                    </h4>
                                                                    <div className="text-pink-600 font-medium text-xs mt-1">{book.meta}</div>
                                                                    <p className="text-xs text-[#6b5462] mt-1">{book.description}</p>
                                                                </Link>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </aside>
                                )}

                            </div>
                        </div>
                    </RouteLoadingOverlay>
                </RouteLoadingViewport>
            </div>
        </div>
    );
}