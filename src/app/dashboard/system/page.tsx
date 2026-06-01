import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import OpenInNewRoundedIcon from "@mui/icons-material/OpenInNewRounded";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const SYSTEM_SLUGS = [
    { slug: "about", label: "關於我們", path: "/about", desc: "網站介紹、與聯絡方式" },
    { slug: "privacy", label: "隱私政策", path: "/privacy", desc: "個人資料蒐集與使用說明" },
    { slug: "terms", label: "免責聲明", path: "/terms", desc: "資訊準確性與責任範圍" },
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
    const articles = await fetchSystemArticles();
    const articleMap = Object.fromEntries(articles.map((a) => [a.slug, a]));

    return (
        <div className="space-y-6">
            <div className="mb-6 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">系統頁面</h1>
                <p className="mt-1 text-sm text-[#8c7382]">
                    管理「關於我們」、「隱私政策」、「免責聲明」等固定頁面的內容。
                </p>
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
                                        {article.status === "published" ? "已發佈" : "草稿"}
                                    </span>
                                )}
                            </div>

                            {article ? (
                                <p className="text-xs text-[#a48a99]">
                                    最後更新：{new Date(article.updated_at ?? article.created_at ?? "").toLocaleDateString("zh-TW")}
                                </p>
                            ) : (
                                <p className="text-xs text-red-400">⚠ 尚未建立（請先執行 SQL 初始化）</p>
                            )}

                            <div className="flex gap-2 mt-auto pt-2 border-t border-pink-100/50">
                                {article ? (
                                    <Link
                                        href={`/dashboard/blog/${article.id}?redirect=/dashboard/system`}
                                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg bg-pink-500 px-3 py-2 text-xs font-semibold text-white hover:bg-pink-600 transition"
                                    >
                                        <EditRoundedIcon style={{ fontSize: 14 }} />
                                        編輯內容
                                    </Link>
                                ) : (
                                    <Link
                                        href={`/dashboard/blog/new?redirect=/dashboard/system`}
                                        className="flex-1 flex items-center justify-center gap-1.5 rounded-lg border border-[#f3d5e4] px-3 py-2 text-xs text-[#6b5462] hover:bg-pink-50 transition"
                                    >
                                        + 新增文章（設定 slug: {item.slug}）
                                    </Link>
                                )}
                                <Link
                                    href={item.path}
                                    target="_blank"
                                    className="flex items-center justify-center gap-1 rounded-lg border border-[#f3d5e4] px-3 py-2 text-xs text-[#6b5462] hover:bg-pink-50 transition"
                                >
                                    <OpenInNewRoundedIcon style={{ fontSize: 14 }} />
                                    預覽
                                </Link>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                <strong>提示：</strong>
                系統頁面透過文章的 <code className="bg-amber-100 px-1 rounded text-xs">slug</code> 欄位識別（
                <code className="bg-amber-100 px-1 rounded text-xs">about</code>、
                <code className="bg-amber-100 px-1 rounded text-xs">privacy</code>、
                <code className="bg-amber-100 px-1 rounded text-xs">terms</code>）。
                修改 slug 將導致頁面無法正常顯示。
            </div>
        </div>
    );
}
