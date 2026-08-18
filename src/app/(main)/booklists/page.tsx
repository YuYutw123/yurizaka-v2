/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Metadata } from "next";
import Link from "next/link";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { publicBooklists as pbStr, explore as expStr } from "@/lib/strings";
import SectionHeading from "@/components/ui/SectionHeading";
import EmptyState from "@/components/ui/EmptyState";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import PageHero from "@/components/ui/PageHero";
import BooklistsClientControls from "./BooklistsClientControls";
import "@/styles/globals.css";

export const metadata: Metadata = {
    title: pbStr.metaTitle,
    description: pbStr.metaDesc,
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

export default async function PublicBooklistsPage(props: { searchParams: SearchParams }) {
    const searchParams = await props.searchParams;
    const q = typeof searchParams.q === "string" ? searchParams.q.trim() : "";
    const sort = typeof searchParams.sort === "string" ? searchParams.sort : "dateDesc";

    const supabase = getSupabaseAdmin();

    let query = supabase
        .from("user_book_lists")
        .select("id, name, description, share_token, created_at, user_id, users(username)")
        .eq("is_public", true);

    if (q) {
        query = query.or(`name.ilike.%${q}%,description.ilike.%${q}%`);
    }

    if (sort === "dateAsc") {
        query = query.order("created_at", { ascending: true });
    } else if (sort === "alphaAsc") {
        query = query.order("name", { ascending: true });
    } else if (sort === "alphaDesc") {
        query = query.order("name", { ascending: false });
    } else {
        // default to dateDesc
        query = query.order("created_at", { ascending: false });
    }

    const { data: listsData } = await query.limit(50);

    const listIds = (listsData ?? []).map((l) => l.id);
    let itemsMap: Record<string, string[]> = {};
    let countMap: Record<string, number> = {};

    if (listIds.length > 0) {
        const { data: items } = await supabase
            .from("user_book_list_items")
            .select("list_id, user_books(books(image_url))")
            .in("list_id", listIds)
            .limit(listIds.length * 4);

        for (const item of (items ?? []) as any[]) {
            const listId = item.list_id as string;
            const img = (item.user_books as any)?.books?.image_url;
            if (!itemsMap[listId]) itemsMap[listId] = [];
            if (img && itemsMap[listId].length < 3) {
                itemsMap[listId].push(img);
            }
        }

        const { data: counts } = await supabase
            .from("user_book_list_items")
            .select("list_id")
            .in("list_id", listIds);

        for (const row of (counts ?? []) as any[]) {
            const lid = row.list_id as string;
            countMap[lid] = (countMap[lid] ?? 0) + 1;
        }
    }

    const lists = (listsData ?? []).map((l: any) => ({
        id: l.id,
        name: l.name,
        description: l.description,
        share_slug: l.share_token.substring(0, 8).toUpperCase(),
        created_at: l.created_at,
        author: l.users?.username ?? null,
        coverImages: itemsMap[l.id] ?? [],
        book_count: countMap[l.id] ?? 0,
    }));

    return (
        <div className="min-h-screen bg-gradient-to-b from-[#fff6fb] to-white">
            <PageHero title={pbStr.pageTitle} description={pbStr.pageDesc} />

            <div className="mx-auto max-w-5xl px-4 sm:px-8 py-8">
                <BooklistsClientControls initialQuery={q} initialSort={sort} />

                <div className="mt-8">
                    {lists.length === 0 ? (
                        <EmptyState message={pbStr.noResults} />
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {lists.map((list) => (
                                <Link
                                    key={list.id}
                                    href={`/booklist/${list.share_slug}`}
                                    className="group relative flex flex-col rounded-2xl border border-[#f3d5e4] bg-white shadow-sm hover:shadow-md hover:border-pink-300 transition duration-200 overflow-hidden"
                                >
                                    {/* Cover mosaic */}
                                    <div className="h-28 bg-gradient-to-br from-[#fff0f7] to-pink-100/50 flex items-center justify-center gap-1.5 p-3 overflow-hidden">
                                        {list.coverImages.length > 0 ? (
                                            <div className={`flex gap-1.5 h-full ${list.coverImages.length === 1 ? "justify-center" : ""}`}>
                                                {list.coverImages.map((img: string, i: number) => (
                                                    <div
                                                        key={i}
                                                        className={`overflow-hidden rounded-lg shadow-sm border border-white/80 ${i === 0 && list.coverImages.length > 1 ? "w-20 h-full" : "w-14 h-full"
                                                            }`}
                                                    >
                                                        <img src={img} alt="" className="w-full h-full object-cover transition duration-300 group-hover:scale-105" />
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            <BookCoverPlaceholder text={expStr.emptyList} className="bg-transparent border-none text-pink-200 w-16" />
                                        )}
                                    </div>

                                    {/* Info */}
                                    <div className="flex flex-col flex-1 p-4 gap-1.5">
                                        <h3 className="font-bold text-[#2d1c26] group-hover:text-pink-600 transition line-clamp-1 text-sm">
                                            {list.name}
                                        </h3>
                                        {list.description && (
                                            <p className="text-xs text-[#a48a99] line-clamp-2 leading-relaxed">
                                                {list.description}
                                            </p>
                                        )}
                                        <div className="mt-auto flex items-center justify-between pt-2.5 border-t border-[#f9eef4]">
                                            <div className="flex items-center gap-1.5 text-xs text-[#a48a99]">
                                                <svg className="w-3.5 h-3.5 text-pink-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                                                </svg>
                                                <span className="truncate max-w-[100px]">{list.author ?? expStr.anonymous}</span>
                                            </div>
                                            <div className="flex items-center gap-1 text-xs text-[#a48a99]">
                                                <svg className="w-3.5 h-3.5 text-pink-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                                                </svg>
                                                {pbStr.bookCount(list.book_count)}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Arrow hint */}
                                    <div className="absolute top-2.5 right-2.5 opacity-0 group-hover:opacity-100 transition duration-200">
                                        <div className="w-6 h-6 rounded-full bg-white/90 backdrop-blur-sm border border-pink-100 flex items-center justify-center shadow-sm">
                                            <svg className="w-3 h-3 text-pink-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                                            </svg>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
