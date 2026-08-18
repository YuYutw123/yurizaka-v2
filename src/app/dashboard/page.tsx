import { redirect } from "next/navigation";
import Link from "next/link";
import { requireAuth } from "@/server/requireAuth";
import { listArticlesPaged } from "@/lib/repositories/articleRepository";
import { dashboard as dashStr } from "@/lib/strings";
import MenuBookRoundedIcon from "@mui/icons-material/MenuBookRounded";
import ArticleRoundedIcon from "@mui/icons-material/ArticleRounded";
import ViewCarouselRoundedIcon from "@mui/icons-material/ViewCarouselRounded";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import WebRoundedIcon from "@mui/icons-material/WebRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import "@/styles/globals.css";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
    let user: Awaited<ReturnType<typeof requireAuth>>;
    try {
        user = await requireAuth();
    } catch {
        redirect("/login");
    }

    if (user.role === "viewer" || user.is_suspended) {
        redirect("/settings");
    }
    // writer 直接導向文章管理，不顯示 Dashboard 首頁
    if (user.role === "writer") {
        redirect("/dashboard/blog");
    }

    const { items: articles } = await listArticlesPaged({ pageSize: 1000 });

    const publishedCount = articles.filter((a) => a.status === "published").length;
    const draftCount = articles.filter((a) => a.status === "draft").length;

    const cards = [
        { label: dashStr.articleCount, value: `${publishedCount}`, desc: dashStr.articleCountDesc },
        { label: dashStr.draftCount, value: `${draftCount}`, desc: dashStr.draftCountDesc },
    ];

    // 依角色決定可見的功能選單（writer 已在上方 redirect 移走，不會達到這裡）
    const allMenuItems = [
        { title: dashStr.sidebar.bookManagement, href: "/dashboard/books", icon: MenuBookRoundedIcon, roles: ["admin", "editor", "author"] },
        { title: dashStr.sidebar.articleManagement, href: "/dashboard/blog", icon: ArticleRoundedIcon, roles: ["admin", "editor", "author"] },
        { title: dashStr.sidebar.carouselManagement, href: "/dashboard/carousels", icon: ViewCarouselRoundedIcon, roles: ["admin", "editor", "author"] },
        { title: dashStr.sidebar.userManager, href: "/dashboard/users", icon: BadgeRoundedIcon, roles: ["admin"] },
        { title: dashStr.sidebar.systemPages, href: "/dashboard/system", icon: WebRoundedIcon, roles: ["admin"] },
        { title: dashStr.sidebar.logManager, href: "/dashboard/system/logs", icon: HistoryRoundedIcon, roles: ["admin"] },
    ];

    const menuItems = allMenuItems.filter((item) => item.roles.includes(user.role));

    return (
        <div className="space-y-6">
            <div className="mb-6 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.overviewTitle}</h1>
                <p className="mt-1 text-sm text-[#8c7382]">{dashStr.overviewDesc}</p>
            </div>

            <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {cards.map((card) => (
                    <div
                        key={card.label}
                        className="rounded-2xl border border-[#f3d5e4] bg-white p-6 shadow-sm hover:shadow-md transition duration-200"
                    >
                        <p className="text-sm text-[#8c7382]">{card.label}</p>
                        <p className="mt-2 text-3xl font-semibold text-[#2d1c26]">{card.value}</p>
                        <p className="mt-3 text-sm text-[#6b5462]">{card.desc}</p>
                    </div>
                ))}
            </section>

            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    return (
                        <Link
                            key={item.title}
                            href={item.href}
                            className="group flex items-center justify-between rounded-2xl border border-[#f3d5e4] bg-white p-5 shadow-sm transition duration-200 hover:border-pink-300 hover:shadow-md"
                        >
                            <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-pink-50 text-pink-500 group-hover:bg-pink-100 group-hover:text-pink-600 transition-colors">
                                    <Icon fontSize="small" />
                                </div>
                                <span className="font-medium text-[#2d1c26] group-hover:text-pink-600 transition-colors">
                                    {item.title}
                                </span>
                            </div>
                            <span className="text-pink-300 group-hover:text-pink-500 transition-colors">
                                →
                            </span>
                        </Link>
                    );
                })}
            </section>
        </div>
    );
}
