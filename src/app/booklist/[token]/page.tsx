import { notFound } from "next/navigation";
import { NO_INDEX, buildMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import SharedBooklist from "./SharedBooklist";
import "@/styles/globals.css";
import { booklist as blStr } from "@/lib/strings";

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
    if (!data) return { title: blStr.notFound, robots: NO_INDEX };
    // 以第一本有封面的書作為分享圖
    const cover = (data.books as { imageUrl?: string | null }[]).find((b) => b.imageUrl)?.imageUrl ?? null;

    return buildMetadata({
        title: blStr.metaTitle(data.list.name),
        description: data.list.description || blStr.metaDesc(data.books.length),
        path: `/booklist/${token}`,
        images: cover ? [{ url: cover, alt: data.list.name }] : undefined,
    });
}

export default async function SharedBooklistPage({ params }: Params) {
    const { token } = await params;
    const data = await fetchSharedList(token);
    if (!data) notFound();

    return <SharedBooklist list={data.list} books={data.books} />;
}
