import { redirect } from "next/navigation";
import { requireAuth } from "@/server/requireAuth";
import { listArticles } from "@/lib/repositories/articleRepository";
import { dashboard as dashStr } from "@/lib/strings";
import "@/styles/globals.css";

export default async function DashboardPage() {
    try {
        const user = await requireAuth();
        if (user.role === "viewer") {
            redirect("/settings");
        }
    } catch {
        redirect("/login");
    }

    const [articles] = await Promise.all([
        listArticles({ status: "all" }),
    ]);

    const publishedCount = articles.filter((article) => article.status === "published").length;
    const draftCount = articles.filter((article) => article.status === "draft").length;

    const cards = [
        { label: dashStr.articleCount, value: `${publishedCount}`, desc: dashStr.articleCountDesc },
        { label: dashStr.draftCount, value: `${draftCount}`, desc: dashStr.draftCountDesc },
    ];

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
        </div>
    );
}
