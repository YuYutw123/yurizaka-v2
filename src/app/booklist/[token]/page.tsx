import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SharedBooklistClient from "./SharedBooklistClient";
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
    if (!data) return { title: blStr.notFound };

    return {
        title: blStr.metaTitle(data.list.name),
        description: data.list.description ?? blStr.metaDesc(data.books.length),
        openGraph: {
            title: blStr.metaTitle(data.list.name),
            description: data.list.description ?? blStr.metaDesc(data.books.length),
            type: "website",
        },
        alternates: {
            canonical: `/booklist/${token}`,
        },
    };
}

export default async function SharedBooklistPage({ params }: Params) {
    const { token } = await params;
    const data = await fetchSharedList(token);
    if (!data) notFound();

    return <SharedBooklistClient list={data.list} books={data.books} />;
}
