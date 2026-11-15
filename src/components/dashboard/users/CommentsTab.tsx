"use client";

import { useState } from "react";
import { Badge, Button, Select, Table } from "@mantine/core";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import Paginator from "@/components/ui/Paginator";
import { useAdminList } from "./useAdminList";
import { useSuspendUser } from "./useSuspendUser";
import { DEFAULT_SORT, PAGE_LIMIT, PAGE_SIZE_OPTIONS, type AdminComment } from "./types";
import { dashboard as dashStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";

const SORT_OPTIONS = [
    { value: "created_at_desc", label: dashStr.users.sort.commentDateDesc },
    { value: "created_at_asc", label: dashStr.users.sort.commentDateAsc },
];

function TargetBadge({ type }: { type: AdminComment["type"] }) {
    return (
        <Badge size="xs" variant="outline" color={type === "book" ? "blue" : "pink"}>
            {dashStr.users.targetType[type]}
        </Badge>
    );
}

export default function CommentsTab({ active }: { active: boolean }) {
    const dialog = useCustomDialog();
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_LIMIT);
    const [sort, setSort] = useState(DEFAULT_SORT);

    const { items: comments, loading, refetch, total } = useAdminList<AdminComment>({
        endpoint: "/api/admin/comments",
        dataKey: "comments",
        page,
        sort,
        pageSize,
        enabled: active,
    });
    const suspendUser = useSuspendUser(refetch);

    const deleteComment = async (comment: AdminComment) => {
        if (!(await dialog.confirm(dashStr.users.confirm.deleteComment))) return;
        try {
            const res = await fetch(`/api/admin/comments/${comment.id}?type=${comment.type}`, { method: "DELETE" });
            if (res.ok) void refetch();
            else await dialog.alert(dashStr.users.actions.delFailed);
        } catch {
            await dialog.alert(dashStr.users.actions.delFailed);
        }
    };

    return (
        <>
            <div className="mb-4 flex justify-end">
                <Select
                    className="w-full md:w-48"
                    value={sort}
                    onChange={(val) => {
                        setSort(val || DEFAULT_SORT);
                        setPage(1);
                    }}
                    data={SORT_OPTIONS}
                />
            </div>
            <div className="relative overflow-x-auto">
                <Table verticalSpacing="sm" highlightOnHover style={{ minWidth: 800 }}>
                    <Table.Thead>
                        <Table.Tr>
                            <Table.Th>{dashStr.users.commentsHeaders.author}</Table.Th>
                            <Table.Th>{dashStr.users.commentsHeaders.content}</Table.Th>
                            <Table.Th>{dashStr.users.commentsHeaders.article}</Table.Th>
                            <Table.Th>{dashStr.users.commentsHeaders.time}</Table.Th>
                            <Table.Th className="w-40">{dashStr.users.commentsHeaders.actions}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody className={loading ? "opacity-50 pointer-events-none" : ""}>
                        {comments.map((c) => (
                            <Table.Tr key={c.id}>
                                <Table.Td>
                                    <div className="font-medium text-brand-text flex items-center gap-2">
                                        {c.username}
                                        {c.user_suspended && (
                                            <Badge color="red" size="xs">
                                                {dashStr.users.status.suspended}
                                            </Badge>
                                        )}
                                    </div>
                                </Table.Td>
                                <Table.Td>
                                    <p className="text-sm text-[#4a3642] max-w-sm truncate" title={c.content}>
                                        {c.content}
                                    </p>
                                </Table.Td>
                                <Table.Td>
                                    {c.target_slug ? (
                                        <a href={c.target_slug} target="_blank" className="text-xs text-pink-600 hover:underline flex items-center gap-1.5">
                                            <TargetBadge type={c.type} />
                                            <span className="truncate max-w-[150px]">{c.target_title}</span>
                                        </a>
                                    ) : (
                                        <span className="text-xs text-brand-soft flex items-center gap-1.5">
                                            <TargetBadge type={c.type} />
                                            {c.target_title}
                                        </span>
                                    )}
                                </Table.Td>
                                <Table.Td>
                                    <span className="text-xs text-brand-soft">{formatDate(c.created_at, "yyyy-MM-dd HH:mm:ss")}</span>
                                </Table.Td>
                                <Table.Td>
                                    <div className="flex gap-2">
                                        <Button variant="light" color="red" size="xs" onClick={() => deleteComment(c)}>
                                            {dashStr.users.actions.deleteComment}
                                        </Button>
                                        {!c.user_suspended && (
                                            <Button variant="subtle" color="orange" size="xs" onClick={() => suspendUser(c.user_id, false)}>
                                                {dashStr.users.actions.suspend}
                                            </Button>
                                        )}
                                    </div>
                                </Table.Td>
                            </Table.Tr>
                        ))}
                    </Table.Tbody>
                </Table>
            </div>
            <Paginator
                page={page}
                total={total}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(size) => {
                    setPageSize(size);
                    setPage(1);
                }}
                pageSizeOptions={PAGE_SIZE_OPTIONS}
                disabled={loading}
            />
        </>
    );
}
