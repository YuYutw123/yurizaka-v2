import { notFound } from "next/navigation";
import { format } from "date-fns";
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
import Hero from "@/components/Hero";
import RouteLoadingOverlay from "@/components/utils/RouteLoadingOverlay";
import RouteLoadingViewport from "@/components/utils/RouteLoadingViewport";
import Comments from "@/components/posts/Comment";

type PostPageProps = { params: Promise<{ slug: string }> };


export async function generateMetadata({ params }: PostPageProps) {
    const { slug } = await params;
    const article = await getArticleBySlug(slug);
    if (!article) return {};

    // 從 content 取前 150 字作為 description（去除 markdown/HTML 符號）
    const rawDesc = (article.content ?? "")
        .replace(/<[^>]*>/g, "")
        .replace(/#{1,6}\s/g, "")
        .replace(/\*\*?|__?|~~|`{1,3}/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/\n+/g, " ")
        .trim()
        .slice(0, 150);
    const description = rawDesc || `${article.title} — 百合坂`;

    return {
        title: `${article.title} — 百合坂`,
        description,
        openGraph: {
            title: article.title,
            description,
            type: "article",
            publishedTime: article.date,
            siteName: "百合坂",
            ...(article.thumbnail ? { images: [{ url: article.thumbnail, alt: article.title }] } : {}),
        },
        twitter: {
            card: article.thumbnail ? "summary_large_image" : "summary",
            title: article.title,
            description,
            ...(article.thumbnail ? { images: [article.thumbnail] } : {}),
        },
        alternates: {
            canonical: `/posts/${slug}`,
        },
    };
}

export default async function PostPage({ params }: PostPageProps) {
    const { slug } = await params;
    const article = await getArticleBySlug(slug);
    if (!article) notFound();

    const formattedDate = format(new Date(article.date), "yyyy-MM-dd");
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
                  const currentTags = new Set(article.tags.map(normalize));
                  const currentCategory = article.categoryId?.trim() ? normalize(article.categoryId) : null;

                  const scored = candidates
                      .map((item) => {
                          const tags = (item.tags ?? []).map(normalize);
                          const shared = tags.reduce((count, t) => (currentTags.has(t) ? count + 1 : count), 0);
                          const categoryMatch =
                              currentCategory && item.categoryId?.trim()
                                  ? normalize(item.categoryId) === currentCategory
                                  : false;
                          const score = shared * 2 + (categoryMatch ? 3 : 0);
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

    return (
        <div>
            <Hero imageUrl={article.thumbnail ?? "https://yuyutw123.com/Gallery/image.jpg"} />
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
                                                            首頁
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
                                            <p className="text-xs uppercase text-gray-500">{article.type ?? "Blog"}</p>
                                            <div className="flex text-gray-500">
                                                <span>{formattedDate}</span>
                                            </div>
                                            {article.tags.length > 0 && (
                                                <div className="flex flex-wrap gap-2 text-xs text-[#db2777]">
                                                    {article.tags.map((tag) => (
                                                        <Link
                                                            key={tag}
                                                            href={`/?${new URLSearchParams({ tag }).toString()}`}
                                                            className="rounded-full bg-[#fdf2f8] px-3 py-1 transition hover:bg-[#fce7f3]"
                                                        >
                                                            #{tag}
                                                        </Link>
                                                    ))}
                                                </div>
                                            )}
                                        </header>
                                        {article.password && !unlocked ? (
                                            <PasswordForm slug={article.slug} />
                                        ) : (
                                            <>
                                                <div
                                                    className={`markdown ${markdownStyles.markdown} ${admonitionStyles.admonitionWrapper} prose prose-pale max-w-none`}
                                                >
                                                    <MarkdownRenderer content={article.content} />
                                                </div>
                                                <Comments articleId={article.id} />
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
                                                            <h3 className="text-base font-semibold text-[#1e1220]">推薦書籍</h3>
                                                            <Link href="/worklist" className="text-pink-600 font-semibold text-xs">
                                                                查看更多
                                                            </Link>
                                                        </div>
                                                        <div className="flex flex-col gap-3">
                                                            {recommendedBooks.map((book: BookItem) => (
                                                                <Link
                                                                    key={book.title}
                                                                    href={book.isbn ? `/books/${book.isbn}` : "/worklist"}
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