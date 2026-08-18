import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAuth } from "@/server/requireAuth";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";
import { dashboard as dashStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const SYSTEM_SLUGS = [
    { slug: "about", label: dashStr.systemPage.about, path: "/about", desc: dashStr.systemPage.aboutDesc },
    { slug: "privacy", label: dashStr.systemPage.privacy, path: "/privacy", desc: dashStr.systemPage.privacyDesc },
    { slug: "terms", label: dashStr.systemPage.terms, path: "/terms", desc: dashStr.systemPage.termsDesc },
];

async function fetchSystemArticles() {
    const supabase = getSupabaseAdmin();
    const slugs = SYSTEM_SLUGS.map((s) => s.slug);
    const { data } = await supabase
        .from("articles")
        .select("id, slug, title, status, updated_at, created_at")
        .in("slug", slugs)
        .is("deleted_at", null);
    return (data ?? []) as { id: string; slug: string; title: string; status: string; updated_at?: string; created_at?: string }[];
}

export default async function DashboardSystemPage() {
    const user = await requireAuth();
    // 僅 admin 可存取系統頁面管理
    if (user.role !== "admin") {
        redirect("/dashboard");
    }

    const articles = await fetchSystemArticles();
    const articleMap = Object.fromEntries(articles.map((a) => [a.slug, a]));

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between pb-4 border-b border-[#f3d5e4]">
                <div>
                    <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.systemPage.title}</h1>
                    <p className="mt-1 text-sm text-[#8c7382]">
                        {dashStr.systemPage.desc}
                    </p>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                {SYSTEM_SLUGS.map((item) => {
                    const article = articleMap[item.slug];
                    return (
                        <div
                            key={item.slug}
                            className="rounded-2xl border border-[#f3d5e4] bg-white p-5 shadow-sm hover:border-pink-300 hover:shadow-md transition flex flex-col gap-3"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <h3 className="font-bold text-[#2d1c26] text-base">{item.label}</h3>
                                    <p className="text-xs text-[#8c7382] mt-0.5">{item.desc}</p>
                                </div>
                                {article && (
                                    <span
                                        className={`shrink-0 text-[10px] font-semibold px-2 py-0.5 rounded-full ${article.status === "published"
                                            ? "bg-green-100 text-green-700"
                                            : "bg-amber-100 text-amber-700"
                                            }`}
                                    >
                                        {article.status === "published" ? dashStr.systemPage.statusPublished : dashStr.systemPage.statusDraft}
                                    </span>
                                )}
                            </div>

                            <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="text-xs text-[#8c7382]">
                                    {article ? (
                                        dashStr.systemPage.lastUpdatedPrefix(formatDate(article.updated_at ?? article.created_at ?? ""))
                                    ) : (
                                        <p className="text-xs text-red-400">{dashStr.systemPage.notCreatedWarning}</p>
                                    )}
                                </div>
                            </div>

                            <div className="flex gap-2 mt-auto pt-2 border-t border-pink-100/50">
                                {article ? (
                                    <Link
                                        href={`/dashboard/blog/${article.id}?redirect=/dashboard/system`}
                                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-pink-500 px-3 py-2 text-xs font-semibold text-white hover:bg-pink-600 transition"
                                    >
                                        <EditRoundedIcon style={{ fontSize: 14 }} />
                                        {dashStr.systemPage.editContent}
                                    </Link>
                                ) : (
                                    <Link
                                        href={`/dashboard/blog/new?type=system&slug=${item.slug}`}
                                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-pink-50 px-4 py-2 text-xs font-semibold text-pink-600 hover:bg-pink-100 transition"
                                    >
                                        {dashStr.systemPage.addArticleWithSlug(item.slug)}
                                    </Link>
                                )}
                                <Link
                                    href={item.path}
                                    target="_blank"
                                    className="flex items-center justify-center gap-1 rounded-lg border border-[#f3d5e4] px-3 py-2 text-xs text-[#6b5462] hover:bg-pink-50 transition"
                                >
                                    <OpenInNewRoundedIcon style={{ fontSize: 14 }} />
                                    {dashStr.systemPage.preview}
                                </Link>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
