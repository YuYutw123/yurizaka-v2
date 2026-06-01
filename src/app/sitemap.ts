import { MetadataRoute } from "next";

export const dynamic = "force-static";
export const revalidate = 3600;

type ArticleSummary = {
    slug?: string | null;
    date?: string | null;
    status?: "draft" | "published" | string | null;
};

type BookSummary = {
    isbn?: string | null;
};

function normalizeBaseUrl(): string {
    const envUrl = process.env.DOMAIN || process.env.NEXT_PUBLIC_SITE_URL;
    if (envUrl && envUrl.trim()) {
        return envUrl.replace(/\/$/, "");
    }
    if (process.env.VERCEL_URL) {
        return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
    }
    const port = process.env.PORT ?? "3000";
    return `http://localhost:${port}`;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const domain = normalizeBaseUrl();

    // ── 文章
    let articles: ArticleSummary[] = [];
    try {
        const res = await fetch(`${domain}/api/articles?status=published`, { next: { revalidate } });
        if (res.ok) {
            const payload = await res.json();
            if (Array.isArray(payload.articles)) articles = payload.articles;
        }
    } catch { /* ignore */ }

    const publishedPosts = articles
        .filter((a) => typeof a?.slug === "string" && a.slug)
        .filter((a) => (a.status ?? "published") === "published")
        .map((a) => ({
            url: `${domain}/posts/${a.slug}`,
            lastModified: a.date ?? new Date().toISOString(),
            changeFrequency: "monthly" as const,
            priority: 0.8,
        }));

    // ── 書籍
    let books: BookSummary[] = [];
    try {
        const res = await fetch(`${domain}/api/books?limit=9999`, { next: { revalidate } });
        if (res.ok) {
            const payload = await res.json();
            if (Array.isArray(payload)) books = payload;
            else if (Array.isArray(payload.books)) books = payload.books;
        }
    } catch { /* ignore */ }

    const bookPages = books
        .filter((b) => typeof b?.isbn === "string" && b.isbn)
        .map((b) => ({
            url: `${domain}/books/${b.isbn}`,
            lastModified: new Date().toISOString(),
            changeFrequency: "monthly" as const,
            priority: 0.7,
        }));

    return [
        {
            url: domain,
            lastModified: new Date().toISOString(),
            changeFrequency: "weekly" as const,
            priority: 1.0,
        },
        {
            url: `${domain}/worklist`,
            lastModified: new Date().toISOString(),
            changeFrequency: "weekly" as const,
            priority: 0.9,
        },
        {
            url: `${domain}/explore`,
            lastModified: new Date().toISOString(),
            changeFrequency: "daily" as const,
            priority: 0.8,
        },
        {
            url: `${domain}/about`,
            lastModified: new Date().toISOString(),
            changeFrequency: "monthly" as const,
            priority: 0.6,
        },
        {
            url: `${domain}/privacy`,
            lastModified: new Date().toISOString(),
            changeFrequency: "yearly" as const,
            priority: 0.3,
        },
        {
            url: `${domain}/terms`,
            lastModified: new Date().toISOString(),
            changeFrequency: "yearly" as const,
            priority: 0.3,
        },
        ...publishedPosts,
        ...bookPages,
    ];
}
