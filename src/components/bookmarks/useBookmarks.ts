"use client";

import { useCallback, useEffect, useState } from "react";
import type { BookList, BookmarkedBook } from "./types";

const JSON_HEADERS = { "Content-Type": "application/json" };

/** 收藏與書單的資料狀態及所有 API 操作。UI 編輯狀態留在各元件內。 */
export function useBookmarks() {
    const [bookmarks, setBookmarks] = useState<BookmarkedBook[]>([]);
    const [lists, setLists] = useState<BookList[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function load() {
            try {
                const [bmRes, listRes] = await Promise.all([fetch("/api/books/bookmarks"), fetch("/api/book-lists")]);
                if (bmRes.ok) setBookmarks(await bmRes.json());
                if (listRes.ok) setLists(await listRes.json());
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        }
        void load();
    }, []);

    const removeBookmark = useCallback(async (bookId: string): Promise<boolean> => {
        const res = await fetch("/api/books/bookmarks", {
            method: "POST",
            headers: JSON_HEADERS,
            body: JSON.stringify({ bookId }),
        });
        if (res.ok) setBookmarks((prev) => prev.filter((b) => b.id !== bookId));
        return res.ok;
    }, []);

    const saveNote = useCallback(async (userBookId: string, note: string) => {
        await fetch("/api/books/bookmarks", {
            method: "PATCH",
            headers: JSON_HEADERS,
            body: JSON.stringify({ userBookId, note }),
        });
        setBookmarks((prev) => prev.map((b) => (b.userBookId === userBookId ? { ...b, note } : b)));
    }, []);

    const createList = useCallback(async (name: string): Promise<boolean> => {
        const res = await fetch("/api/book-lists", {
            method: "POST",
            headers: JSON_HEADERS,
            body: JSON.stringify({ name }),
        });
        if (res.ok) {
            const newList: BookList = await res.json();
            setLists((prev) => [...prev, newList]);
        }
        return res.ok;
    }, []);

    const deleteList = useCallback(async (listId: string): Promise<boolean> => {
        const res = await fetch(`/api/book-lists/${listId}`, { method: "DELETE" });
        if (res.ok) {
            setLists((prev) => prev.filter((l) => l.id !== listId));
            setBookmarks((prev) =>
                prev.map((b) => ({
                    ...b,
                    listIds: b.listIds.filter((id) => id !== listId),
                    listNames: b.listNames.filter((_, i) => b.listIds[i] !== listId),
                })),
            );
        }
        return res.ok;
    }, []);

    const updateList = useCallback(
        async (listId: string, patch: Partial<Pick<BookList, "name" | "description" | "is_public">>): Promise<boolean> => {
            const res = await fetch(`/api/book-lists/${listId}`, {
                method: "PATCH",
                headers: JSON_HEADERS,
                body: JSON.stringify(patch),
            });
            if (res.ok) {
                const updated: Partial<BookList> = await res.json().catch(() => ({}));
                setLists((prev) => prev.map((l) => (l.id === listId ? { ...l, ...patch, ...updated } : l)));
            }
            return res.ok;
        },
        [],
    );

    /** 將書加入 / 移出書單（多對多） */
    const toggleBookInList = useCallback(async (userBookId: string, list: BookList) => {
        const res = await fetch(`/api/book-lists/${list.id}/toggle`, {
            method: "POST",
            headers: JSON_HEADERS,
            body: JSON.stringify({ userBookId }),
        });
        if (!res.ok) return;

        const { inList } = (await res.json()) as { inList: boolean };
        setBookmarks((prev) =>
            prev.map((b) => {
                if (b.userBookId !== userBookId) return b;
                if (inList) return { ...b, listIds: [...b.listIds, list.id], listNames: [...b.listNames, list.name] };
                const idx = b.listIds.indexOf(list.id);
                return {
                    ...b,
                    listIds: b.listIds.filter((_, i) => i !== idx),
                    listNames: b.listNames.filter((_, i) => i !== idx),
                };
            }),
        );
        setLists((prev) =>
            prev.map((l) =>
                l.id === list.id ? { ...l, book_count: inList ? l.book_count + 1 : Math.max(0, l.book_count - 1) } : l,
            ),
        );
    }, []);

    return { bookmarks, lists, loading, removeBookmark, saveNote, createList, deleteList, updateList, toggleBookInList };
}
