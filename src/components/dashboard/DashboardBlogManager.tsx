"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { format } from "date-fns";
import PaginationControls from "@/components/home/PaginationControls";
import type { Article } from "@/types/article";
import type { ArticleSortKey } from "@/lib/repositories/articleRepository";
import { dashboard as dashStr } from "@/lib/strings";

interface DashboardBlogManagerProps {
    initialArticles: Article[];
    total: number;
    currentPage: number;
    totalPages: number;
    pageSize: number;
    search: string;
    sort: ArticleSortKey;
    status: "all" | "draft" | "published";
}

const SORT_OPTIONS: { label: string; value: ArticleSortKey }[] = [
    { label: dashStr.blog.sortOptions.dateDesc, value: "date_desc" },
    { label: dashStr.blog.sortOptions.dateAsc, value: "date_asc" },
    { label: dashStr.blog.sortOptions.titleAsc, value: "title_asc" },
    { label: dashStr.blog.sortOptions.titleDesc, value: "title_desc" },
];

const STATUS_OPTIONS = [
    { label: dashStr.blog.statusOptions.all, value: "all" },
    { label: dashStr.blog.statusOptions.published, value: "published" },
    { label: dashStr.blog.statusOptions.draft, value: "draft" },
];

export default function DashboardBlogManager({ initialArticles, total, currentPage, totalPages, pageSize, search, sort, status }: DashboardBlogManagerProps) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [searchTerm, setSearchTerm] = useState(search);
    const [statusFilter, setStatusFilter] = useState(status);

    const updateQuery = (updates: Record<string, string | undefined>) => {
        const params = new URLSearchParams(searchParams.toString());
        Object.entries(updates).forEach(([key, value]) => {
            if (!value) {
                params.delete(key);
            } else {
                params.set(key, value);
            }
        });
        const query = params.toString();
        router.push(`/dashboard/blog${query ? `?${query}` : ""}`);
    };

    async function handleDelete(id: string, title: string) {
        if (!confirm(dashStr.blog.deleteConfirm(title))) return;
        setDeletingId(id);
        const res = await fetch(`/api/articles/${id}`, { method: "DELETE" });
        setDeletingId(null);
        if (!res.ok) {
            alert(dashStr.blog.deleteFailed);
            return;
        }
        router.refresh();
    }

    function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        updateQuery({ search: searchTerm.trim() || undefined, page: undefined });
    }

    function handleSortChange(event: React.ChangeEvent<HTMLSelectElement>) {
        updateQuery({ sort: event.target.value, page: undefined });
    }

    function handleStatusChange(event: React.ChangeEvent<HTMLSelectElement>) {
        setStatusFilter(event.target.value as "all" | "draft" | "published");
        updateQuery({ status: event.target.value, page: undefined });
    }

    return (
        <div className="space-y-8">
            <div className="mb-12 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.blog.pageTitle}</h1>
                <p className="mt-1 text-sm text-[#8c7382]">{dashStr.blog.pageDesc}</p>
            </div>

            <section className="space-y-4">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center md:justify-between">
                    <div className="flex items-center gap-2 text-sm text-[#6b5462]">
                        {dashStr.blog.totalCount(total, pageSize)}
                    </div>
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                            <input
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                placeholder={dashStr.blog.searchPlaceholder}
                                className="rounded-lg border border-[#f3d5e4] px-3 h-[38px] text-sm"
                            />
                            <button
                                type="submit"
                                className="rounded-lg bg-pink-500 px-3 h-[38px] text-sm font-semibold text-white cursor-pointer hover:bg-pink-600 flex items-center justify-center"
                            >
                                {dashStr.blog.search}
                            </button>
                        </form>
                        <label className="flex items-center gap-2 text-sm text-[#6b5462]">
                            {dashStr.blog.sortLabel}
                            <select
                                value={sort}
                                onChange={handleSortChange}
                                className="rounded-lg border border-[#f3d5e4] px-3 h-[38px] text-sm bg-white"
                            >
                                {SORT_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex items-center gap-2 text-sm text-[#6b5462]">
                            {dashStr.blog.statusLabel}
                            <select
                                value={statusFilter}
                                onChange={handleStatusChange}
                                className="rounded-lg border border-[#f3d5e4] px-3 h-[38px] text-sm bg-white"
                            >
                                {STATUS_OPTIONS.map((option) => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <Link
                            href="/dashboard/blog/new"
                            className="rounded-lg bg-pink-900 px-4 h-[38px] text-sm font-medium text-white flex items-center justify-center"
                        >
                            {dashStr.blog.addArticle}
                        </Link>
                    </div>
                </div>

                {initialArticles.length === 0 ? (
                    <p className="text-sm text-[#6b5462]">{dashStr.blog.noArticles}</p>
                ) : (
                    <div className="space-y-4">
                        {initialArticles.map((post) => (
                            <article key={post.id} className="rounded-xl border border-[#f3d5e4] px-4 py-3 text-sm text-[#6b5462]">
                                <div className="flex flex-wrap items-center gap-3">
                                    <p className="font-semibold text-[#2d1c26]">{post.title}</p>
                                    {post.category && (
                                        <span className="rounded-full bg-pink-50 border border-pink-100 px-2 py-0.5 text-xs text-pink-700 font-semibold">
                                            {post.category}
                                        </span>
                                    )}
                                    {post.status === "draft" && (
                                        <span className="rounded-full bg-yellow-100 px-3 py-1 text-xs font-semibold text-yellow-700">
                                            {dashStr.blog.draft}
                                        </span>
                                    )}
                                    {post.readTime && <span className="text-xs text-[#8c7382]">{post.readTime}</span>}
                                    <span className="text-xs text-[#8c7382]">
                                        {format(new Date(post.date), "yyyy-MM-dd")}
                                    </span>
                                </div>
                                <p className="mt-2 text-[#6b5462] line-clamp-2">{post.description}</p>
                                <div className="mt-3 flex flex-wrap gap-3 text-xs text-[#6b5462]">
                                    <Link href={`/posts/${post.slug}`} className="hover:text-pink-600 transition">
                                        {dashStr.blog.viewFront}
                                    </Link>
                                    <Link href={`/dashboard/blog/${post.id}`} className="hover:text-pink-600 transition">
                                        {dashStr.blog.edit}
                                    </Link>
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(post.id, post.title)}
                                        disabled={deletingId === post.id}
                                        className="hover:text-rose-600 transition disabled:opacity-50 cursor-pointer"
                                    >
                                        {deletingId === post.id ? dashStr.blog.deleting : dashStr.blog.delete}
                                    </button>
                                    <span>Tags: {post.tags.join(", ") || dashStr.blog.tagsEmpty}</span>
                                </div>
                            </article>
                        ))}
                    </div>
                )}

                <PaginationControls
                    basePath="/dashboard/blog"
                    currentPage={currentPage}
                    totalPages={totalPages}
                    queryParams={{
                        search: search || undefined,
                        sort,
                        status: statusFilter !== "all" ? statusFilter : undefined,
                    }}
                />
            </section>
        </div>
    );
}