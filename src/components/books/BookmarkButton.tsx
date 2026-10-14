"use client";

import { IconBookmark, IconBookmarkFilled } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Popover } from "@mantine/core";
import BookmarkFolderPicker, { type FolderOption } from "./BookmarkFolderPicker";
import { books as bookStr, bookmarks as bmStr } from "@/lib/strings";

interface BookmarkButtonProps {
    bookId: string;
    size?: "sm" | "md";
    isLoggedIn?: boolean;
}

export let globalIsLoggedIn: boolean | null = null;
export let globalAuthPromise: Promise<boolean> | null = null;

export function getGlobalIsLoggedIn(): boolean | null {
    return globalIsLoggedIn;
}

export async function checkIsLoggedIn(): Promise<boolean> {
    if (globalIsLoggedIn !== null) return globalIsLoggedIn;
    if (globalAuthPromise) return globalAuthPromise;

    globalAuthPromise = (async (): Promise<boolean> => {
        try {
            const res = await fetch("/api/auth/me");
            if (res.ok) {
                const data = await res.json();
                globalIsLoggedIn = !!data?.user;
            } else {
                globalIsLoggedIn = false;
            }
        } catch {
            globalIsLoggedIn = false;
        }
        return globalIsLoggedIn;
    })();

    return globalAuthPromise;
}

const JSON_HEADERS = { "Content-Type": "application/json" };

/** 將書加入 / 移出收藏夾，回傳操作後是否在收藏夾中 */
async function toggleFolder(listId: string, userBookId: string): Promise<boolean | null> {
    const res = await fetch(`/api/book-lists/${listId}/toggle`, {
        method: "POST",
        headers: JSON_HEADERS,
        body: JSON.stringify({ userBookId }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { inList: boolean };
    return data.inList;
}

export default function BookmarkButton({ bookId, size = "md", isLoggedIn }: BookmarkButtonProps): React.ReactElement | null {
    const router = useRouter();
    const [authChecked, setAuthChecked] = useState<boolean>(() => isLoggedIn !== undefined || globalIsLoggedIn !== null);
    const [userLoggedIn, setUserLoggedIn] = useState<boolean>(() => isLoggedIn ?? globalIsLoggedIn ?? false);

    const [loading, setLoading] = useState<boolean>(true);
    const [bookmarked, setBookmarked] = useState<boolean>(false);
    const [userBookId, setUserBookId] = useState<string | null>(null);
    /** 已收藏時：書目前所在的收藏夾 */
    const [memberListIds, setMemberListIds] = useState<string[]>([]);

    const [open, setOpen] = useState<boolean>(false);
    const [lists, setLists] = useState<FolderOption[]>([]);
    const [listsLoading, setListsLoading] = useState<boolean>(false);
    /** 尚未收藏時：準備一起加入的收藏夾 */
    const [selectedListIds, setSelectedListIds] = useState<string[]>([]);
    const [busyListId, setBusyListId] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState<boolean>(false);

    useEffect(() => {
        let mounted = true;

        const init = async (): Promise<void> => {
            let loggedIn = userLoggedIn;
            if (!authChecked) {
                loggedIn = await checkIsLoggedIn();
                if (mounted) {
                    setUserLoggedIn(loggedIn);
                    setAuthChecked(true);
                }
            }

            if (!loggedIn) {
                if (mounted) setLoading(false);
                return;
            }

            try {
                const res = await fetch(`/api/books/bookmarks?bookId=${bookId}`);
                if (res.ok && mounted) {
                    const data = await res.json();
                    setBookmarked(data.bookmarked);
                    setUserBookId(data.userBookId ?? null);
                    setMemberListIds(data.listIds ?? []);
                }
            } catch (err) {
                console.error("Failed to fetch bookmark status", err);
            } finally {
                if (mounted) setLoading(false);
            }
        };

        void init();
        return () => {
            mounted = false;
        };
    }, [bookId, authChecked, userLoggedIn]);

    // 開啟時載入使用者的收藏夾
    useEffect(() => {
        if (!open) return;
        setListsLoading(true);
        fetch("/api/book-lists")
            .then((r) => r.json())
            .then((data: FolderOption[]) => {
                if (Array.isArray(data)) setLists(data);
            })
            .catch(() => {})
            .finally(() => setListsLoading(false));
    }, [open]);

    const handleButtonClick = () => {
        if (submitting) return;
        if (!userLoggedIn) {
            router.push("/login");
            return;
        }
        if (!open) setSelectedListIds([]);
        setOpen((prev) => !prev);
    };

    /** 已收藏：即時加入 / 移出收藏夾 */
    const toggleMembership = async (listId: string) => {
        if (!userBookId) return;
        setBusyListId(listId);
        try {
            const inList = await toggleFolder(listId, userBookId);
            if (inList === null) {
                alert(bookStr.bookmarkOpFailed);
                return;
            }
            setMemberListIds((prev) => (inList ? [...prev, listId] : prev.filter((id) => id !== listId)));
        } finally {
            setBusyListId(null);
        }
    };

    const toggleSelection = (listId: string) => {
        setSelectedListIds((prev) => (prev.includes(listId) ? prev.filter((x) => x !== listId) : [...prev, listId]));
    };

    const handleCreateFolder = async (name: string): Promise<boolean> => {
        const res = await fetch("/api/book-lists", {
            method: "POST",
            headers: JSON_HEADERS,
            body: JSON.stringify({ name }),
        });
        if (!res.ok) return false;
        const newList = (await res.json()) as FolderOption;
        setLists((prev) => [...prev, newList]);
        if (bookmarked) await toggleMembership(newList.id);
        else setSelectedListIds((prev) => [...prev, newList.id]);
        return true;
    };

    /** 尚未收藏：建立收藏並一起加入選取的收藏夾 */
    const handleConfirmBookmark = async () => {
        setSubmitting(true);
        try {
            const res = await fetch("/api/books/bookmarks", {
                method: "POST",
                headers: JSON_HEADERS,
                body: JSON.stringify({ bookId }),
            });
            if (res.status === 401) {
                router.push("/login");
                return;
            }
            if (!res.ok) throw new Error("failed");
            const data = await res.json();
            const newUserBookId: string | null = data.userBookId ?? null;
            setBookmarked(data.bookmarked);
            setUserBookId(newUserBookId);

            let added: string[] = [];
            if (newUserBookId && selectedListIds.length > 0) {
                const results = await Promise.all(selectedListIds.map((listId) => toggleFolder(listId, newUserBookId)));
                added = selectedListIds.filter((_, i) => results[i] === true);
                if (added.length < selectedListIds.length) alert(bookStr.bookmarkOpFailed);
            }
            setMemberListIds(added);
            setOpen(false);
        } catch {
            alert(bookStr.bookmarkOpFailed);
        } finally {
            setSubmitting(false);
        }
    };

    const handleUnbookmark = async () => {
        setSubmitting(true);
        try {
            const res = await fetch("/api/books/bookmarks", {
                method: "POST",
                headers: JSON_HEADERS,
                body: JSON.stringify({ bookId }),
            });
            if (res.status === 401) {
                router.push("/login");
                return;
            }
            if (res.status === 409) {
                alert(bmStr.removeFromListsFirst);
                return;
            }
            if (!res.ok) throw new Error("failed");
            const data = await res.json();
            setBookmarked(data.bookmarked);
            setUserBookId(null);
            setMemberListIds([]);
            setOpen(false);
        } catch {
            alert(bookStr.bookmarkOpFailed);
        } finally {
            setSubmitting(false);
        }
    };

    if (authChecked && !userLoggedIn) return null;

    const sizeClass = size === "sm" ? "h-8 w-8" : "h-10 w-10";
    const spinnerClass = `animate-spin rounded-full border-2 border-pink-200 border-t-pink-500 ${size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"}`;
    const iconClass = size === "sm" ? "w-4 h-4" : "w-5 h-5";

    if (loading) {
        return (
            <div className={`flex items-center justify-center rounded-full border border-pink-100 bg-white shadow-sm ${sizeClass}`}>
                <div className={spinnerClass} />
            </div>
        );
    }

    return (
        <Popover
            opened={open}
            onChange={setOpen}
            position="bottom-end"
            offset={8}
            shadow="xl"
            radius="lg"
            withinPortal
            closeOnClickOutside={!submitting}
        >
            <Popover.Target>
                <button
                    type="button"
                    onClick={handleButtonClick}
                    disabled={submitting}
                    aria-expanded={open}
                    className={`inline-flex items-center justify-center rounded-full border shadow-sm transition hover:scale-110 duration-200 cursor-pointer disabled:opacity-60 ${sizeClass} ${
                        bookmarked
                            ? "border-pink-300 bg-pink-50 text-pink-600"
                            : open
                              ? "border-pink-400 bg-pink-50 text-pink-500"
                              : "border-pink-200 bg-white text-pink-400 hover:text-pink-500 hover:border-pink-200"
                    }`}
                    title={bookmarked ? bookStr.manageFolders : bookStr.bookmark}
                >
                    {submitting ? (
                        <div className={spinnerClass} />
                    ) : bookmarked ? (
                        <IconBookmarkFilled className={iconClass} />
                    ) : (
                        <IconBookmark className={iconClass} />
                    )}
                </button>
            </Popover.Target>
            <Popover.Dropdown p={0} className="border-brand-border">
                <BookmarkFolderPicker
                    mode={bookmarked ? "manage" : "add"}
                    lists={lists}
                    listsLoading={listsLoading}
                    checkedIds={bookmarked ? memberListIds : selectedListIds}
                    busyListId={busyListId}
                    submitting={submitting}
                    onToggle={bookmarked ? toggleMembership : toggleSelection}
                    onCreateFolder={handleCreateFolder}
                    onConfirm={handleConfirmBookmark}
                    onUnbookmark={handleUnbookmark}
                />
            </Popover.Dropdown>
        </Popover>
    );
}
