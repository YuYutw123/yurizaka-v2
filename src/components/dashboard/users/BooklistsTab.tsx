"use client";

import { useState } from "react";
import { Badge, Button, Select, Table } from "@mantine/core";
import { IconEyeOff } from "@tabler/icons-react";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import Paginator from "@/components/ui/Paginator";
import { useAdminList } from "./useAdminList";
import { useSuspendUser } from "./useSuspendUser";
import { DEFAULT_SORT, PAGE_LIMIT, PAGE_SIZE_OPTIONS, type AdminBooklist } from "./types";
import { dashboard as dashStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";

const SORT_OPTIONS = [
    { value: "created_at_desc", label: dashStr.users.sort.booklistDateDesc },
    { value: "created_at_asc", label: dashStr.users.sort.booklistDateAsc },
    { value: "name_asc", label: dashStr.users.sort.booklistNameAsc },
    { value: "name_desc", label: dashStr.users.sort.booklistNameDesc },
];

export default function BooklistsTab({ active }: { active: boolean }) {
    const dialog = useCustomDialog();
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_LIMIT);
    const [sort, setSort] = useState(DEFAULT_SORT);

    const { items: booklists, loading, refetch, total } = useAdminList<AdminBooklist>({
        endpoint: "/api/admin/booklists",
        dataKey: "booklists",
        page,
        sort,
        pageSize,
        enabled: active,
    });
    const suspendUser = useSuspendUser(refetch);

    const hideBooklist = async (listId: string) => {
        if (!(await dialog.confirm(dashStr.users.confirm.hideBooklist))) return;
        try {
            const res = await fetch(`/api/admin/booklists/${listId}/hide`, { method: "POST" });
            if (res.ok) void refetch();
            else await dialog.alert(dashStr.users.actions.opFailed);
        } catch {
            await dialog.alert(dashStr.users.actions.opFailed);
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
                            <Table.Th>{dashStr.users.booklistsHeaders.author}</Table.Th>
                            <Table.Th>{dashStr.users.booklistsHeaders.name}</Table.Th>
                            <Table.Th>{dashStr.users.booklistsHeaders.desc}</Table.Th>
                            <Table.Th>{dashStr.users.booklistsHeaders.time}</Table.Th>
                            <Table.Th className="w-40">{dashStr.users.booklistsHeaders.actions}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody className={loading ? "opacity-50 pointer-events-none" : ""}>
                        {booklists.map((b) => (
                            <Table.Tr key={b.id}>
                                <Table.Td>
                                    <div className="font-medium text-brand-text flex items-center gap-2">
                                        {b.username}
                                        {b.user_suspended && (
                                            <Badge color="red" size="xs">
                                                {dashStr.users.status.suspended}
                                            </Badge>
                                        )}
                                    </div>
                                </Table.Td>
                                <Table.Td>
                                    <div className="font-medium text-brand-text">{b.name}</div>
                                </Table.Td>
                                <Table.Td>
                                    <p className="text-sm text-[#4a3642] max-w-sm truncate" title={b.description || ""}>
                                        {b.description || dashStr.users.noDesc}
                                    </p>
                                </Table.Td>
                                <Table.Td>
                                    <span className="text-xs text-brand-soft">{formatDate(b.created_at, "yyyy-MM-dd HH:mm:ss")}</span>
                                </Table.Td>
                                <Table.Td>
                                    <div className="flex gap-2">
                                        <Button
                                            variant="light"
                                            color="orange"
                                            size="xs"
                                            onClick={() => hideBooklist(b.id)}
                                            leftSection={<IconEyeOff size={20} />}
                                        >
                                            {dashStr.users.actions.hide}
                                        </Button>
                                        {!b.user_suspended && (
                                            <Button variant="subtle" color="orange" size="xs" onClick={() => suspendUser(b.user_id, false)}>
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
