"use client";

import { useState } from "react";
import { ActionIcon, Badge, Button, Select, Table, TextInput } from "@mantine/core";
import { IconBan, IconRestore, IconSearch, IconTrash } from "@tabler/icons-react";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import Paginator from "@/components/ui/Paginator";
import { readApiError, useAdminList } from "./useAdminList";
import { useSuspendUser } from "./useSuspendUser";
import { DEFAULT_SORT, PAGE_LIMIT, PAGE_SIZE_OPTIONS, type AdminUser } from "./types";
import { dashboard as dashStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";

type UsersTabProps = {
    active: boolean;
    currentUserId?: string;
};

const SORT_OPTIONS = [
    { value: "created_at_desc", label: dashStr.users.sort.dateDesc },
    { value: "created_at_asc", label: dashStr.users.sort.dateAsc },
    { value: "username_asc", label: dashStr.users.sort.nameAsc },
    { value: "username_desc", label: dashStr.users.sort.nameDesc },
];

const ADMIN_ROLE_OPTIONS = [{ value: "admin", label: "admin" }];
const ROLE_OPTIONS = [
    { value: "editor", label: "editor" },
    { value: "viewer", label: "viewer" },
];

export default function UsersTab({ active, currentUserId }: UsersTabProps) {
    const dialog = useCustomDialog();
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(PAGE_LIMIT);
    const [search, setSearch] = useState("");
    const [sort, setSort] = useState(DEFAULT_SORT);

    const { items: users, loading, refetch, total } = useAdminList<AdminUser>({
        endpoint: "/api/admin/users",
        dataKey: "users",
        page,
        sort,
        pageSize,
        search,
        enabled: active,
    });
    const suspendUser = useSuspendUser(refetch);

    const changeRole = async (userId: string, role: string) => {
        if (!(await dialog.confirm(dashStr.users.confirm.changeRole(role)))) {
            void refetch();
            return;
        }
        try {
            const res = await fetch(`/api/admin/users/${userId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role }),
            });
            if (!res.ok) await dialog.alert((await readApiError(res)) || dashStr.users.actions.opFailed);
        } catch {
            await dialog.alert(dashStr.users.actions.opFailed);
        }
        void refetch();
    };

    const deleteUser = async (userId: string) => {
        if (!(await dialog.confirm(dashStr.users.confirm.delete))) return;
        try {
            const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
            if (res.ok) void refetch();
            else await dialog.alert((await readApiError(res)) || dashStr.users.actions.delFailed);
        } catch {
            await dialog.alert(dashStr.users.actions.delFailed);
        }
    };

    return (
        <>
            <div className="mb-4 flex flex-col md:flex-row gap-4 max-w-xl">
                <TextInput
                    className="flex-1"
                    placeholder={dashStr.users.searchPlaceholder}
                    leftSection={<IconSearch size={20} />}
                    value={search}
                    onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                    }}
                    radius="md"
                />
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
                            <Table.Th>{dashStr.users.tableHeaders.account}</Table.Th>
                            <Table.Th>{dashStr.users.tableHeaders.role}</Table.Th>
                            <Table.Th>{dashStr.users.tableHeaders.status}</Table.Th>
                            <Table.Th>{dashStr.users.tableHeaders.comments}</Table.Th>
                            <Table.Th>{dashStr.users.tableHeaders.booklists}</Table.Th>
                            <Table.Th>{dashStr.users.tableHeaders.registerDate}</Table.Th>
                            <Table.Th className="w-32">{dashStr.users.tableHeaders.actions}</Table.Th>
                        </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody className={loading ? "opacity-50 pointer-events-none" : ""}>
                        {users.map((u) => {
                            const locked = u.id === currentUserId || u.role === "admin";
                            return (
                                <Table.Tr key={u.id}>
                                    <Table.Td>
                                        <div className="font-medium text-brand-text">{u.username}</div>
                                        <div className="text-xs text-brand-soft">{u.email}</div>
                                    </Table.Td>
                                    <Table.Td>
                                        <Select
                                            value={u.role}
                                            data={u.role === "admin" ? ADMIN_ROLE_OPTIONS : ROLE_OPTIONS}
                                            size="xs"
                                            w={100}
                                            disabled={locked}
                                            onChange={(val) => val && changeRole(u.id, val)}
                                            styles={{ input: { fontWeight: 500, color: u.role === "admin" ? "#7048e8" : "#495057" } }}
                                        />
                                    </Table.Td>
                                    <Table.Td>
                                        {u.is_suspended ? (
                                            <Badge color="red" variant="filled">
                                                {dashStr.users.status.suspended}
                                            </Badge>
                                        ) : (
                                            <Badge color="green" variant="light">
                                                {dashStr.users.status.normal}
                                            </Badge>
                                        )}
                                    </Table.Td>
                                    <Table.Td>{u.comment_count}</Table.Td>
                                    <Table.Td>{u.public_booklist_count}</Table.Td>
                                    <Table.Td>
                                        <span className="text-sm text-brand-muted">{formatDate(u.created_at)}</span>
                                    </Table.Td>
                                    <Table.Td>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="light"
                                                color={u.is_suspended ? "green" : "orange"}
                                                size="xs"
                                                onClick={() => suspendUser(u.id, u.is_suspended)}
                                                disabled={locked}
                                                leftSection={u.is_suspended ? <IconRestore size={20} /> : <IconBan size={20} />}
                                            >
                                                {u.is_suspended ? dashStr.users.actions.unsuspend : dashStr.users.actions.suspend}
                                            </Button>
                                            <ActionIcon variant="light" color="red" onClick={() => deleteUser(u.id)} disabled={locked}>
                                                <IconTrash size={20} />
                                            </ActionIcon>
                                        </div>
                                    </Table.Td>
                                </Table.Tr>
                            );
                        })}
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
