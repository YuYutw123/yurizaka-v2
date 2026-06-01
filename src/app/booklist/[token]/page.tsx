import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SharedBooklistClient from "./SharedBooklistClient";
import "@/styles/globals.css";

type Params = { params: Promise<{ token: string }> };

async function fetchSharedList(slug: string) {
    try {
        const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
        const res = await fetch(`${baseUrl}/api/book-lists/shared/${slug}`, { cache: "no-store" });
        if (!res.ok) return null;
        return res.json();
    } catch { return null; }
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
    const { token } = await params;
    const data = await fetchSharedList(token);
    if (!data) return { title: "書單不存在 — 百合坂" };
    return {
        title: `${data.list.name} — 百合坂書單`,
        description: data.list.description ?? `${data.books.length} 本精選書籍`,
        openGraph: {
            title: data.list.name,
            description: data.list.description ?? `${data.books.length} 本精選書籍`,
            type: "website",
        },
    };
}

export default async function SharedBooklistPage({ params }: Params) {
    const { token } = await params;
    const data = await fetchSharedList(token);
    if (!data) notFound();

    return <SharedBooklistClient list={data.list} books={data.books} />;
}
