"use client";

import { useEffect, useState, useCallback } from "react";
import {
    Table,
    Badge,
    ActionIcon,
    Loader,
    Pagination,
    Button,
    Tabs,
    TextInput,
    Select
} from "@mantine/core";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import BlockRoundedIcon from "@mui/icons-material/BlockRounded";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";
import RestoreRoundedIcon from "@mui/icons-material/RestoreRounded";
import { dashboard as dashStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";

type User = {
    id: string;
    created_at: string;
    username: string;
    email: string;
    is_suspended: boolean;
    role: string;
    comment_count: number;
    public_booklist_count: number;
};

type CommentData = {
    id: string;
    content: string;
    created_at: string;
    user_id: string;
    username: string;
    user_suspended: boolean;
    type: "article" | "book";
    target_id: string;
    target_title: string;
    target_slug: string | null;
};

type BooklistData = {
    id: string;
    name: string;
    description: string;
    created_at: string;
    user_id: string;
    username: string;
    user_suspended: boolean;
};

interface DashboardUserManagerProps {
    currentUserId?: string;
}

export default function DashboardUserManager({ currentUserId }: DashboardUserManagerProps) {
    const dialog = useCustomDialog();
    const [activeTab, setActiveTab] = useState<string | null>("users");

    // Users Tab State
    const [users, setUsers] = useState<User[]>([]);
    const [usersTotal, setUsersTotal] = useState(0);
    const [usersPage, setUsersPage] = useState(1);
    const [usersSearch, setUsersSearch] = useState("");
    const [usersSort, setUsersSort] = useState("created_at_desc");
    const [usersLoading, setUsersLoading] = useState(false);

    // Comments Tab State
    const [comments, setComments] = useState<CommentData[]>([]);
    const [commentsTotal, setCommentsTotal] = useState(0);
    const [commentsPage, setCommentsPage] = useState(1);
    const [commentsSort, setCommentsSort] = useState("created_at_desc");
    const [commentsLoading, setCommentsLoading] = useState(false);

    // Booklists Tab State
    const [booklists, setBooklists] = useState<BooklistData[]>([]);
    const [booklistsTotal, setBooklistsTotal] = useState(0);
    const [booklistsPage, setBooklistsPage] = useState(1);
    const [booklistsSort, setBooklistsSort] = useState("created_at_desc");
    const [booklistsLoading, setBooklistsLoading] = useState(false);

    const limit = 20;

    const fetchUsers = useCallback(async () => {
        setUsersLoading(true);
        try {
            const order = usersSort.endsWith('_asc') ? 'asc' : 'desc';
            const by = usersSort.replace('_asc', '').replace('_desc', '');
            const res = await fetch(`/api/admin/users?page=${usersPage}&limit=${limit}&search=${encodeURIComponent(usersSearch)}&sortBy=${by}&sortOrder=${order}`);
            if (res.ok) {
                const data = await res.json();
                setUsers(data.users || []);
                setUsersTotal(data.total || 0);
            }
        } finally {
            setUsersLoading(false);
        }
    }, [usersPage, usersSearch, usersSort]);

    const fetchComments = useCallback(async () => {
        setCommentsLoading(true);
        try {
            const order = commentsSort.endsWith('_asc') ? 'asc' : 'desc';
            const by = commentsSort.replace('_asc', '').replace('_desc', '');
            const res = await fetch(`/api/admin/comments?page=${commentsPage}&limit=${limit}&sortBy=${by}&sortOrder=${order}`);
            if (res.ok) {
                const data = await res.json();
                setComments(data.comments || []);
                setCommentsTotal(data.total || 0);
            }
        } finally {
            setCommentsLoading(false);
        }
    }, [commentsPage, commentsSort]);

    const fetchBooklists = useCallback(async () => {
        setBooklistsLoading(true);
        try {
            const order = booklistsSort.endsWith('_asc') ? 'asc' : 'desc';
            const by = booklistsSort.replace('_asc', '').replace('_desc', '');
            const res = await fetch(`/api/admin/booklists?page=${booklistsPage}&limit=${limit}&sortBy=${by}&sortOrder=${order}`);
            if (res.ok) {
                const data = await res.json();
                setBooklists(data.booklists || []);
                setBooklistsTotal(data.total || 0);
            }
        } finally {
            setBooklistsLoading(false);
        }
    }, [booklistsPage, booklistsSort]);

    useEffect(() => {
        if (activeTab === "users") fetchUsers();
        if (activeTab === "comments") fetchComments();
        if (activeTab === "booklists") fetchBooklists();
    }, [activeTab, fetchUsers, fetchComments, fetchBooklists]);

    const handleSuspendUser = async (userId: string, currentStatus: boolean) => {
        if (!await dialog.confirm(dashStr.users.confirm.suspend(currentStatus))) return;
        try {
            const res = await fetch(`/api/admin/users/${userId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ is_suspended: !currentStatus })
            });
            if (res.ok) {
                if (activeTab === "users") fetchUsers();
                if (activeTab === "comments") fetchComments();
                if (activeTab === "booklists") fetchBooklists();
            } else {
                const err = await res.json();
                await dialog.alert((err instanceof Error ? err.message : String(err)) || dashStr.users.actions.opFailed);
            }
        } catch (err) {
            await dialog.alert(dashStr.users.actions.opFailed);
        }
    };

    const handleRoleChange = async (userId: string, newRole: string) => {
        if (!await dialog.confirm(dashStr.users.confirm.changeRole(newRole))) {
            fetchUsers();
            return;
        }
        try {
            const res = await fetch(`/api/admin/users/${userId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role: newRole })
            });
            if (res.ok) {
                fetchUsers();
            } else {
                const err = await res.json();
                await dialog.alert((err instanceof Error ? err.message : String(err)) || dashStr.users.actions.opFailed);
                fetchUsers();
            }
        } catch (err) {
            await dialog.alert(dashStr.users.actions.opFailed);
            fetchUsers();
        }
    };

    const handleDeleteUser = async (userId: string) => {
        if (!await dialog.confirm(dashStr.users.confirm.delete)) return;
        try {
            const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
            if (res.ok) {
                fetchUsers();
            } else {
                const err = await res.json();
                await dialog.alert((err instanceof Error ? err.message : String(err)) || dashStr.users.actions.delFailed);
            }
        } catch (err) {
            await dialog.alert(dashStr.users.actions.delFailed);
        }
    };

    const handleDeleteComment = async (commentId: string, type: "article" | "book") => {
        if (!await dialog.confirm(dashStr.users.confirm.deleteComment)) return;
        try {
            const res = await fetch(`/api/admin/comments/${commentId}?type=${type}`, { method: "DELETE" });
            if (res.ok) {
                fetchComments();
            } else {
                await dialog.alert(dashStr.users.actions.delFailed);
            }
        } catch (err) {
            await dialog.alert(dashStr.users.actions.delFailed);
        }
    };

    const handleHideBooklist = async (listId: string) => {
        if (!await dialog.confirm(dashStr.users.confirm.hideBooklist)) return;
        try {
            const res = await fetch(`/api/admin/booklists/${listId}/hide`, { method: "POST" });
            if (res.ok) {
                fetchBooklists();
            } else {
                await dialog.alert(dashStr.users.actions.opFailed);
            }
        } catch (err) {
            await dialog.alert(dashStr.users.actions.opFailed);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.users.pageTitle}</h1>
                    <p className="text-sm text-[#a48a99] mt-1">{dashStr.users.pageDesc}</p>
                </div>
            </div>

            <Tabs value={activeTab} onChange={setActiveTab} color="pink" variant="outline" radius="md">
                <Tabs.List className="bg-white rounded-t-xl px-2 pt-2 border-b-0">
                    <Tabs.Tab value="users" className="font-semibold">{dashStr.users.tabs.users}</Tabs.Tab>
                    <Tabs.Tab value="comments" className="font-semibold">{dashStr.users.tabs.comments}</Tabs.Tab>
                    <Tabs.Tab value="booklists" className="font-semibold">{dashStr.users.tabs.booklists}</Tabs.Tab>
                </Tabs.List>

                <div className="mt-4 bg-white p-4">
                    <Tabs.Panel value="users">
                        <div className="mb-4 flex flex-col md:flex-row gap-4 max-w-xl">
                            <TextInput
                                className="flex-1"
                                placeholder={dashStr.users.searchPlaceholder}
                                leftSection={<SearchRoundedIcon fontSize="small" />}
                                value={usersSearch}
                                onChange={(e) => {
                                    setUsersSearch(e.target.value);
                                    setUsersPage(1);
                                }}
                                radius="md"
                            />
                            <Select
                                className="w-full md:w-48"
                                value={usersSort}
                                onChange={(val) => {
                                    setUsersSort(val || 'created_at_desc');
                                    setUsersPage(1);
                                }}
                                data={[
                                    { value: 'created_at_desc', label: dashStr.users.sort.dateDesc },
                                    { value: 'created_at_asc', label: dashStr.users.sort.dateAsc },
                                    { value: 'username_asc', label: dashStr.users.sort.nameAsc },
                                    { value: 'username_desc', label: dashStr.users.sort.nameDesc },
                                ]}
                                radius="md"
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
                                <Table.Tbody className={usersLoading ? "opacity-50 pointer-events-none" : ""}>
                                    {users.map((u) => (
                                        <Table.Tr key={u.id}>
                                            <Table.Td>
                                                <div className="font-medium text-[#2d1c26]">{u.username}</div>
                                                <div className="text-xs text-[#a48a99]">{u.email}</div>
                                            </Table.Td>
                                            <Table.Td>
                                                <Select
                                                    value={u.role}
                                                    data={
                                                        u.role === "admin"
                                                            ? [{ value: "admin", label: "admin" }]
                                                            : [
                                                                { value: "editor", label: "editor" },
                                                                { value: "viewer", label: "viewer" },
                                                              ]
                                                    }
                                                    size="xs"
                                                    w={100}
                                                    disabled={u.id === currentUserId || u.role === "admin"}
                                                    onChange={(val) => {
                                                        if (val) handleRoleChange(u.id, val);
                                                    }}
                                                    styles={{
                                                        input: {
                                                            fontWeight: 500,
                                                            color: u.role === 'admin' ? '#7048e8' : '#495057',
                                                        }
                                                    }}
                                                />
                                            </Table.Td>
                                            <Table.Td>
                                                {u.is_suspended ? (
                                                    <Badge color="red" variant="filled">{dashStr.users.status.suspended}</Badge>
                                                ) : (
                                                    <Badge color="green" variant="light">{dashStr.users.status.normal}</Badge>
                                                )}
                                            </Table.Td>
                                            <Table.Td>{u.comment_count}</Table.Td>
                                            <Table.Td>{u.public_booklist_count}</Table.Td>
                                            <Table.Td>
                                                <span className="text-sm text-[#6b5462]">
                                                    {formatDate(u.created_at)}
                                                </span>
                                            </Table.Td>
                                            <Table.Td>
                                                <div className="flex gap-2">
                                                    <Button
                                                        variant="light"
                                                        color={u.is_suspended ? "green" : "orange"}
                                                        size="xs"
                                                        onClick={() => handleSuspendUser(u.id, u.is_suspended)}
                                                        disabled={u.id === currentUserId || u.role === "admin"}
                                                        leftSection={u.is_suspended ? <RestoreRoundedIcon fontSize="small" /> : <BlockRoundedIcon fontSize="small" />}
                                                    >
                                                        {u.is_suspended ? dashStr.users.actions.unsuspend : dashStr.users.actions.suspend}
                                                    </Button>
                                                    <ActionIcon variant="light" color="red" onClick={() => handleDeleteUser(u.id)} disabled={u.id === currentUserId || u.role === "admin"}>
                                                        <DeleteRoundedIcon fontSize="small" />
                                                    </ActionIcon>
                                                </div>
                                            </Table.Td>
                                        </Table.Tr>
                                    ))}
                                </Table.Tbody>
                            </Table>
                        </div>
                        {Math.ceil(usersTotal / limit) > 1 && (
                            <div className="mt-4 flex justify-end">
                                <Pagination total={Math.ceil(usersTotal / limit)} value={usersPage} onChange={setUsersPage} color="pink" />
                            </div>
                        )}
                    </Tabs.Panel>

                    <Tabs.Panel value="comments">
                        <div className="mb-4 flex justify-end">
                            <Select
                                className="w-full md:w-48"
                                value={commentsSort}
                                onChange={(val) => {
                                    setCommentsSort(val || 'created_at_desc');
                                    setCommentsPage(1);
                                }}
                                data={[
                                    { value: 'created_at_desc', label: dashStr.users.sort.commentDateDesc },
                                    { value: 'created_at_asc', label: dashStr.users.sort.commentDateAsc },
                                ]}
                                radius="md"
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
                                <Table.Tbody className={commentsLoading ? "opacity-50 pointer-events-none" : ""}>
                                    {comments.map((c) => (
                                        <Table.Tr key={c.id}>
                                            <Table.Td>
                                                <div className="font-medium text-[#2d1c26] flex items-center gap-2">
                                                    {c.username}
                                                    {c.user_suspended && <Badge color="red" size="xs">{dashStr.users.status.suspended}</Badge>}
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
                                                        <Badge size="xs" variant="outline" color={c.type === "book" ? "blue" : "pink"}>
                                                            {c.type === "book" ? "書籍" : "文章"}
                                                        </Badge>
                                                        <span className="truncate max-w-[150px]">{c.target_title}</span>
                                                    </a>
                                                ) : (
                                                    <span className="text-xs text-[#a48a99] flex items-center gap-1.5">
                                                        <Badge size="xs" variant="outline" color={c.type === "book" ? "blue" : "pink"}>
                                                            {c.type === "book" ? "書籍" : "文章"}
                                                        </Badge>
                                                        {c.target_title}
                                                    </span>
                                                )}
                                            </Table.Td>
                                            <Table.Td>
                                                <span className="text-xs text-[#a48a99]">
                                                    {formatDate(c.created_at, "yyyy-MM-dd HH:mm:ss")}
                                                </span>
                                            </Table.Td>
                                            <Table.Td>
                                                <div className="flex gap-2">
                                                    <Button variant="light" color="red" size="xs" onClick={() => handleDeleteComment(c.id, c.type)}>
                                                        {dashStr.users.actions.deleteComment}
                                                    </Button>
                                                    {!c.user_suspended && (
                                                        <Button variant="subtle" color="orange" size="xs" onClick={() => handleSuspendUser(c.user_id, false)}>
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
                        {Math.ceil(commentsTotal / limit) > 1 && (
                            <div className="mt-4 flex justify-end">
                                <Pagination total={Math.ceil(commentsTotal / limit)} value={commentsPage} onChange={setCommentsPage} color="pink" />
                            </div>
                        )}
                    </Tabs.Panel>

                    <Tabs.Panel value="booklists">
                        <div className="mb-4 flex justify-end">
                            <Select
                                className="w-full md:w-48"
                                value={booklistsSort}
                                onChange={(val) => {
                                    setBooklistsSort(val || 'created_at_desc');
                                    setBooklistsPage(1);
                                }}
                                data={[
                                    { value: 'created_at_desc', label: dashStr.users.sort.booklistDateDesc },
                                    { value: 'created_at_asc', label: dashStr.users.sort.booklistDateAsc },
                                    { value: 'name_asc', label: dashStr.users.sort.booklistNameAsc },
                                    { value: 'name_desc', label: dashStr.users.sort.booklistNameDesc },
                                ]}
                                radius="md"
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
                                <Table.Tbody className={booklistsLoading ? "opacity-50 pointer-events-none" : ""}>
                                    {booklists.map((b) => (
                                        <Table.Tr key={b.id}>
                                            <Table.Td>
                                                <div className="font-medium text-[#2d1c26] flex items-center gap-2">
                                                    {b.username}
                                                    {b.user_suspended && <Badge color="red" size="xs">{dashStr.users.status.suspended}</Badge>}
                                                </div>
                                            </Table.Td>
                                            <Table.Td>
                                                <div className="font-medium text-[#2d1c26]">{b.name}</div>
                                            </Table.Td>
                                            <Table.Td>
                                                <p className="text-sm text-[#4a3642] max-w-sm truncate" title={b.description || ""}>
                                                    {b.description || dashStr.users.noDesc}
                                                </p>
                                            </Table.Td>
                                            <Table.Td>
                                                <span className="text-xs text-[#a48a99]">
                                                    {formatDate(b.created_at, "yyyy-MM-dd HH:mm:ss")}
                                                </span>
                                            </Table.Td>
                                            <Table.Td>
                                                <div className="flex gap-2">
                                                    <Button variant="light" color="orange" size="xs" onClick={() => handleHideBooklist(b.id)} leftSection={<VisibilityOffRoundedIcon fontSize="small" />}>
                                                        {dashStr.users.actions.hide}
                                                    </Button>
                                                    {!b.user_suspended && (
                                                        <Button variant="subtle" color="orange" size="xs" onClick={() => handleSuspendUser(b.user_id, false)}>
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
                        {Math.ceil(booklistsTotal / limit) > 1 && (
                            <div className="mt-4 flex justify-end">
                                <Pagination total={Math.ceil(booklistsTotal / limit)} value={booklistsPage} onChange={setBooklistsPage} color="pink" />
                            </div>
                        )}
                    </Tabs.Panel>
                </div>
            </Tabs>
        </div>
    );
}
