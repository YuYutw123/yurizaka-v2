"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { format } from "date-fns";
import { Pagination, Table, Badge, Menu, ActionIcon, Text, Group } from "@mantine/core";
import type { Article } from "@/types/article";
import type { ArticleSortKey } from "@/lib/repositories/articleRepository";
import { dashboard as dashStr } from "@/lib/strings";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import MoreVertRoundedIcon from "@mui/icons-material/MoreVertRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";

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
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between pb-4">
                <div>
                    <h1 className="text-3xl font-bold text-[#2d1c26]">{dashStr.blog.pageTitle}</h1>
                    <p className="mt-1 text-sm text-[#8c7382]">{dashStr.blog.pageDesc}</p>
                </div>
                <Link
                    href="/dashboard/blog/new"
                    className="inline-flex items-center gap-2 rounded-xl bg-pink-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700 w-fit"
                >
                    <AddRoundedIcon fontSize="small" />
                    <span>{dashStr.blog.addArticle}</span>
                </Link>
            </div>

            <section className="space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
                        <input
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            placeholder={dashStr.blog.searchPlaceholder}
                            className="rounded-lg border border-[#f3d5e4] px-3 h-[38px] text-sm"
                        />
                        <button
                            type="submit"
                            className="rounded-lg bg-pink-600 px-4 h-[38px] text-sm font-semibold text-white shadow-sm transition hover:bg-pink-700 flex items-center justify-center cursor-pointer"
                        >
                            {dashStr.blog.search}
                        </button>
                    </form>
                    <div className="flex items-center gap-3">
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
                    </div>
                </div>

                {initialArticles.length === 0 ? (
                    <p className="text-sm text-[#6b5462]">{dashStr.blog.noArticles}</p>
                ) : (
                    <div className="rounded-2xl border border-pink-100 bg-white p-4 sm:p-6 shadow-sm">
                        <div className="relative overflow-x-auto">
                            <Table verticalSpacing="sm" highlightOnHover style={{ minWidth: 800 }}>
                                <Table.Thead>
                                    <Table.Tr>
                                        <Table.Th>{dashStr.blog.columns.title}</Table.Th>
                                        <Table.Th>{dashStr.blog.columns.category}</Table.Th>
                                        <Table.Th>{dashStr.blog.columns.status}</Table.Th>
                                        <Table.Th>{dashStr.blog.columns.date}</Table.Th>
                                        <Table.Th className="w-32">{dashStr.blog.columns.actions}</Table.Th>
                                    </Table.Tr>
                                </Table.Thead>
                                <Table.Tbody>
                                    {initialArticles.map((post) => (
                                        <Table.Tr key={post.id}>
                                            <Table.Td>
                                                <div className="flex flex-col">
                                                    <Text size="sm" fw={600} c="#2d1c26" lineClamp={1} className="max-w-[200px] md:max-w-[400px]">
                                                        {post.title}
                                                    </Text>
                                                    {post.description && (
                                                        <Text size="xs" c="#a48a99" lineClamp={1} className="max-w-[200px] md:max-w-[400px]">
                                                            {post.description}
                                                        </Text>
                                                    )}
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                {post.category ? (
                                                    <Badge variant="outline" color="pink" size="sm">
                                                        {post.category}
                                                    </Badge>
                                                ) : (
                                                    <Text size="sm" c="#a48a99">—</Text>
                                                )}
                                            </Table.Td>
                                            <Table.Td>
                                                {post.status === "draft" ? (
                                                    <Badge variant="light" color="yellow" size="sm">
                                                        {dashStr.blog.draft}
                                                    </Badge>
                                                ) : (
                                                    <Badge variant="light" color="green" size="sm">
                                                        {dashStr.blog.statusOptions.published}
                                                    </Badge>
                                                )}
                                            </Table.Td>
                                            <Table.Td>
                                                <Text size="sm" c="#6b5462">
                                                    {format(new Date(post.date), "yyyy-MM-dd")}
                                                </Text>
                                            </Table.Td>
                                            <Table.Td>
                                                <Menu position="bottom-end" withArrow>
                                                    <Menu.Target>
                                                        <ActionIcon variant="subtle" color="gray" radius="md">
                                                            <MoreVertRoundedIcon fontSize="small" />
                                                        </ActionIcon>
                                                    </Menu.Target>
                                                    <Menu.Dropdown>
                                                        <Menu.Item
                                                            leftSection={<VisibilityRoundedIcon fontSize="small" />}
                                                            component={Link}
                                                            href={`/posts/${post.slug}`}
                                                        >
                                                            {dashStr.blog.viewFront}
                                                        </Menu.Item>
                                                        <Menu.Item
                                                            leftSection={<EditRoundedIcon fontSize="small" />}
                                                            component={Link}
                                                            href={`/dashboard/blog/${post.id}`}
                                                        >
                                                            {dashStr.blog.edit}
                                                        </Menu.Item>
                                                        <Menu.Item
                                                            color="red"
                                                            leftSection={<DeleteRoundedIcon fontSize="small" />}
                                                            onClick={() => handleDelete(post.id, post.title)}
                                                            disabled={deletingId === post.id}
                                                        >
                                                            {deletingId === post.id ? dashStr.blog.deleting : dashStr.blog.delete}
                                                        </Menu.Item>
                                                    </Menu.Dropdown>
                                                </Menu>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </div>
                    </div>
                )}

                {totalPages > 1 && (
                    <div className="mt-6 flex flex-col items-center justify-between gap-4 border-t border-pink-50 pt-4 sm:flex-row">
                        <div className="text-sm text-[#a48a99]">
                            {dashStr.blog.totalCount(total, pageSize)}
                        </div>
                        <Pagination
                            total={totalPages}
                            value={currentPage}
                            onChange={(p: number) => updateQuery({ page: p.toString() })}
                            color="pink"
                        />
                    </div>
                )}
            </section>
        </div>
    );
}