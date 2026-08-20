"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import DeleteRoundedIcon from "@mui/icons-material/DeleteRounded";
import BookmarkIcon from "@mui/icons-material/Bookmark";
import PlaylistAddIcon from "@mui/icons-material/PlaylistAdd";
import ShareIcon from "@mui/icons-material/Share";
import LockOpenIcon from "@mui/icons-material/LockOpen";
import LockIcon from "@mui/icons-material/Lock";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import CheckIcon from "@mui/icons-material/Check";
import AddIcon from "@mui/icons-material/Add";
import EditRoundedIcon from "@mui/icons-material/EditRounded";
import { bookmarks as bmStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";
import "@/styles/globals.css";

interface BookmarkedBook {
    userBookId: string;
    id: string;
    title: string;
    isbn: string;
    imageUrl: string | null;
    author: string | null;
    bookmarkedAt: string;
    note: string;
    listIds: string[];
    listNames: string[];
}

interface BookList {
    id: string;
    name: string;
    description: string | null;
    is_public: boolean;
    share_token: string;
    share_slug: string;
    book_count: number;
}

export default function BookmarksPage() {
    const [bookmarks, setBookmarks] = useState<BookmarkedBook[]>([]);
    const [lists, setLists] = useState<BookList[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeListId, setActiveListId] = useState<string | null>("all");

    // 書單建立
    const [creatingList, setCreatingList] = useState(false);
    const [newListName, setNewListName] = useState("");
    const [savingList, setSavingList] = useState(false);

    // 備註編輯
    const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
    const [noteValue, setNoteValue] = useState("");
    const [savingNote, setSavingNote] = useState(false);

    // 書單管理 dropdown
    const [managingBookId, setManagingBookId] = useState<string | null>(null);
    const [togglingListId, setTogglingListId] = useState<string | null>(null);

    const noteRef = useRef<HTMLTextAreaElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);

    // 搜尋 filter
    const [filterQuery, setFilterQuery] = useState("");

    // 書單描述編輯
    const [editingDescId, setEditingDescId] = useState<string | null>(null);
    const [descValue, setDescValue] = useState("");
    const [savingDesc, setSavingDesc] = useState(false);

    // 書單標題編輯
    const [editingNameId, setEditingNameId] = useState<string | null>(null);
    const [nameValue, setNameValue] = useState("");
    const [savingName, setSavingName] = useState(false);

    const fetchAll = async () => {
        setLoading(true);
        try {
            const [bmRes, listRes] = await Promise.all([
                fetch("/api/books/bookmarks"),
                fetch("/api/book-lists"),
            ]);
            if (bmRes.ok) setBookmarks(await bmRes.json());
            if (listRes.ok) setLists(await listRes.json());
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchAll(); }, []);

    useEffect(() => {
        if (editingNoteId && noteRef.current) noteRef.current.focus();
    }, [editingNoteId]);

    // 點外側關閉 dropdown
    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
                setManagingBookId(null);
            }
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    const baseBooks =
        activeListId === "all"
            ? bookmarks
            : activeListId === "uncategorized"
                ? bookmarks.filter((b) => b.listIds.length === 0)
                : bookmarks.filter((b) => b.listIds.includes(activeListId!));

    const displayedBooks = filterQuery.trim()
        ? baseBooks.filter((b) =>
            b.title.toLowerCase().includes(filterQuery.toLowerCase()) ||
            (b.author ?? "").toLowerCase().includes(filterQuery.toLowerCase())
        )
        : baseBooks;

    const handleRemove = async (e: React.MouseEvent, bookId: string) => {
        e.preventDefault(); e.stopPropagation();

        const targetBook = bookmarks.find((b) => b.id === bookId);
        if (targetBook && targetBook.listIds.length > 0) {
            alert(bmStr.removeFromListsFirst);
            return;
        }

        if (!confirm(bmStr.removeConfirm)) return;
        
        const res = await fetch("/api/books/bookmarks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ bookId }),
        });
        if (res.ok) {
            setBookmarks((prev) => prev.filter((b) => b.id !== bookId));
        } else {
            alert("移除失敗");
        }
    };

    // ── 建立書單
    const handleCreateList = async () => {
        if (!newListName.trim()) return;
        setSavingList(true);
        try {
            const res = await fetch("/api/book-lists", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: newListName.trim() }),
            });
            if (res.ok) {
                const newList = await res.json();
                setLists((prev) => [...prev, newList]);
                setNewListName(""); setCreatingList(false);
            }
        } finally { setSavingList(false); }
    };

    // ── 刪除書單
    const handleDeleteList = async (listId: string) => {
        if (!confirm(bmStr.deleteListConfirm)) return;
        const res = await fetch(`/api/book-lists/${listId}`, { method: "DELETE" });
        if (res.ok) {
            setLists((prev) => prev.filter((l) => l.id !== listId));
            setBookmarks((prev) =>
                prev.map((b) => ({
                    ...b,
                    listIds: b.listIds.filter((id) => id !== listId),
                    listNames: b.listNames.filter((_, i) => b.listIds[i] !== listId),
                }))
            );
            if (activeListId === listId) setActiveListId("all");
        }
    };

    // ── 切換公開/私人
    const handleTogglePublic = async (list: BookList) => {
        const res = await fetch(`/api/book-lists/${list.id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ is_public: !list.is_public }),
        });
        if (res.ok) {
            const updated = await res.json();
            setLists((prev) => prev.map((l) => (l.id === list.id ? { ...l, ...updated } : l)));
        }
    };

    // ── 儲存書單描述
    const handleSaveDescription = async (listId: string) => {
        setSavingDesc(true);
        try {
            const res = await fetch(`/api/book-lists/${listId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ description: descValue }),
            });
            if (res.ok) {
                setLists((prev) =>
                    prev.map((l) => (l.id === listId ? { ...l, description: descValue || null } : l))
                );
                setEditingDescId(null);
            }
        } finally {
            setSavingDesc(false);
        }
    };

    // ── 儲存書單名稱
    const handleSaveName = async (listId: string) => {
        if (!nameValue.trim()) return;
        setSavingName(true);
        try {
            const res = await fetch(`/api/book-lists/${listId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: nameValue }),
            });
            if (res.ok) {
                setLists((prev) =>
                    prev.map((l) => (l.id === listId ? { ...l, name: nameValue } : l))
                );
                setEditingNameId(null);
            }
        } finally {
            setSavingName(false);
        }
    };

    // ── 複製分享連結
    const handleCopyLink = (slug: string) => {
        const url = `${window.location.origin}/booklist/${slug}`;
        navigator.clipboard.writeText(url).then(() => alert(bmStr.copyLinkSuccess));
    };

    // ── 儲存備註
    const handleSaveNote = async (userBookId: string) => {
        setSavingNote(true);
        try {
            await fetch("/api/books/bookmarks", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userBookId, note: noteValue }),
            });
            setBookmarks((prev) =>
                prev.map((b) => (b.userBookId === userBookId ? { ...b, note: noteValue } : b))
            );
            setEditingNoteId(null);
        } finally { setSavingNote(false); }
    };

    // ── Toggle 書單歸屬（多對多）
    const handleToggleList = async (userBookId: string, listId: string, listName: string) => {
        setTogglingListId(listId);
        try {
            const res = await fetch(`/api/book-lists/${listId}/toggle`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ userBookId }),
            });
            if (res.ok) {
                const { inList } = await res.json();
                setBookmarks((prev) =>
                    prev.map((b) => {
                        if (b.userBookId !== userBookId) return b;
                        if (inList) {
                            return {
                                ...b,
                                listIds: [...b.listIds, listId],
                                listNames: [...b.listNames, listName],
                            };
                        } else {
                            const idx = b.listIds.indexOf(listId);
                            return {
                                ...b,
                                listIds: b.listIds.filter((_, i) => i !== idx),
                                listNames: b.listNames.filter((_, i) => i !== idx),
                            };
                        }
                    })
                );
                // 更新書單計數
                setLists((prev) =>
                    prev.map((l) =>
                        l.id === listId
                            ? { ...l, book_count: inList ? l.book_count + 1 : Math.max(0, l.book_count - 1) }
                            : l
                    )
                );
            }
        } finally { setTogglingListId(null); }
    };

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-pink-300 border-t-pink-600" />
            </div>
        );
    }

    return (
        <div>
            {/* Header */}
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#f3d5e4] pb-4">
                <div>
                    <h1 className="text-2xl font-bold text-[#2d1c26]">{bmStr.pageTitle}</h1>
                    <p className="mt-1 text-sm text-[#8c7382]">{bmStr.pageSubtitle}</p>
                </div>
                <span className="w-fit rounded-full bg-pink-50 px-3 py-1 text-xs font-semibold text-pink-700 border border-pink-100">
                    {bmStr.totalCount(bookmarks.length)}
                </span>
            </div>

            <div className="flex flex-col md:flex-row gap-6">
                {/* ── 行動端：書單選擇滑動列 */}
                <div className="md:hidden">
                    <div className="flex gap-2 overflow-x-auto pb-3 -mx-4 px-4 scrollbar-none scroll-smooth">
                        {/* 全部 */}
                        <button
                            onClick={() => setActiveListId("all")}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition ${activeListId === "all"
                                    ? "bg-pink-500 text-white border-pink-500 shadow-sm"
                                    : "bg-white text-[#2d1c26] border-[#f3d5e4] hover:bg-pink-50/50"
                                }`}
                        >
                            {bmStr.allBookmarks} ({bookmarks.length})
                        </button>

                        {/* 未分類 */}
                        <button
                            onClick={() => setActiveListId("uncategorized")}
                            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition ${activeListId === "uncategorized"
                                    ? "bg-pink-500 text-white border-pink-500 shadow-sm"
                                    : "bg-white text-[#2d1c26] border-[#f3d5e4] hover:bg-pink-50/50"
                                }`}
                        >
                            {bmStr.uncategorized} ({bookmarks.filter((b) => b.listIds.length === 0).length})
                        </button>

                        {/* 各書單 */}
                        {lists.map((list) => (
                            <button
                                key={list.id}
                                onClick={() => setActiveListId(list.id)}
                                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition flex items-center gap-1.5 ${activeListId === list.id
                                        ? "bg-pink-500 text-white border-pink-500 shadow-sm"
                                        : "bg-white text-[#2d1c26] border-[#f3d5e4] hover:bg-pink-50/50"
                                    }`}
                            >
                                <span>{list.name}</span>
                                {list.is_public && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                                )}
                                <span className="opacity-70">({list.book_count})</span>
                            </button>
                        ))}

                        {/* {bmStr.createList} */}
                        {creatingList ? (
                            <div className="flex items-center gap-1.5 bg-white border border-[#f3d5e4] rounded-full px-2.5 py-1 shrink-0">
                                <input
                                    autoFocus
                                    value={newListName}
                                    onChange={(e) => setNewListName(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") handleCreateList();
                                        if (e.key === "Escape") {
                                            setCreatingList(false);
                                            setNewListName("");
                                        }
                                    }}
                                    placeholder={bmStr.listNamePlaceholder}
                                    className="w-20 bg-transparent text-xs text-[#2d1c26] focus:outline-none"
                                />
                                <button
                                    onClick={handleCreateList}
                                    disabled={savingList}
                                    className="text-xs font-semibold text-pink-500 hover:text-pink-600 disabled:opacity-50"
                                >
                                    {savingList ? bmStr.creating : bmStr.create}
                                </button>
                                <button
                                    onClick={() => {
                                        setCreatingList(false);
                                        setNewListName("");
                                    }}
                                    className="text-xs text-[#6b5462] hover:text-pink-600"
                                >
                                    {bmStr.cancel}
                                </button>
                            </div>
                        ) : (
                            <button
                                onClick={() => setCreatingList(true)}
                                className="inline-flex items-center gap-1 rounded-full border border-[#f3d5e4] bg-white px-3 py-1.5 text-xs font-medium text-[#a48a99] hover:text-pink-600 transition shrink-0"
                            >
                                <AddIcon style={{ fontSize: 12 }} />
                                {bmStr.createList}
                            </button>
                        )}
                    </div>
                </div>

                {/* ── 桌面端：書單面板 */}
                <aside className="hidden md:block w-52 shrink-0">
                    <div className="sticky top-20 rounded-xl border border-[#f3d5e4] bg-white shadow-sm overflow-hidden">
                        <div className="px-4 pt-4 pb-2 text-xs font-semibold text-[#6b5462] uppercase tracking-wide">
                            {bmStr.sidebarHeader}
                        </div>

                        {/* 全部 */}
                        <button onClick={() => setActiveListId("all")}
                            className={`w-full flex items-center justify-between px-4 py-2 text-sm transition ${activeListId === "all" ? "bg-pink-50 text-pink-700 font-semibold" : "text-[#2d1c26] hover:bg-pink-50/50"}`}>
                            <span className="flex items-center gap-2">
                                <BookmarkIcon fontSize="small" className="text-pink-400" />
                                {bmStr.allBookmarks}
                            </span>
                            <span className="text-xs text-[#a48a99]">{bookmarks.length}</span>
                        </button>

                        {/* 未分類 */}
                        <button onClick={() => setActiveListId("uncategorized")}
                            className={`w-full flex items-center justify-between px-4 py-2 text-sm transition ${activeListId === "uncategorized" ? "bg-pink-50 text-pink-700 font-semibold" : "text-[#2d1c26] hover:bg-pink-50/50"}`}>
                            <span>{bmStr.uncategorized}</span>
                            <span className="text-xs text-[#a48a99]">{bookmarks.filter((b) => b.listIds.length === 0).length}</span>
                        </button>

                        {/* 各書單 */}
                        {lists.map((list) => (
                            <div key={list.id} className="group relative">
                                <button onClick={() => setActiveListId(list.id)}
                                    className={`w-full flex items-center justify-between px-4 py-2 text-sm transition ${activeListId === list.id ? "bg-pink-50 text-pink-700 font-semibold" : "text-[#2d1c26] hover:bg-pink-50/50"}`}>
                                    <span className="truncate max-w-[90px] text-left">{list.name}</span>
                                    <div className="flex items-center gap-1">
                                        {list.is_public && (
                                            <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" title={bmStr.publicBadge} />
                                        )}
                                        <span className="text-xs text-[#a48a99]">{list.book_count}</span>
                                    </div>
                                </button>

                                {/* hover 操作按鈕 */}
                                <div className="absolute right-1 top-1/2 -translate-y-1/2 hidden group-hover:flex items-center gap-0.5 bg-white/95 backdrop-blur-sm rounded pl-1">
                                    <button onClick={() => handleTogglePublic(list)}
                                        title={bmStr.shareStatusTitle(list.is_public)}
                                        className="p-1 rounded text-[#a48a99] hover:text-pink-600 transition">
                                        {list.is_public ? <LockOpenIcon style={{ fontSize: 13 }} /> : <LockIcon style={{ fontSize: 13 }} />}
                                    </button>
                                    {list.is_public && (
                                        <button onClick={() => handleCopyLink(list.share_slug)}
                                            title={bmStr.copyShareLink}
                                            className="p-1 rounded text-[#a48a99] hover:text-pink-600 transition">
                                            <ShareIcon style={{ fontSize: 13 }} />
                                        </button>
                                    )}
                                    <button onClick={() => handleDeleteList(list.id)}
                                        title={bmStr.deleteList}
                                        className="p-1 rounded text-[#a48a99] hover:text-rose-500 transition">
                                        <DeleteOutlineIcon style={{ fontSize: 13 }} />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {/* {bmStr.createList} */}
                        <div className="px-4 py-3 border-t border-[#f3d5e4]">
                            {creatingList ? (
                                <div className="flex flex-col gap-2">
                                    <input autoFocus value={newListName}
                                        onChange={(e) => setNewListName(e.target.value)}
                                        onKeyDown={(e) => { if (e.key === "Enter") handleCreateList(); if (e.key === "Escape") setCreatingList(false); }}
                                        placeholder="書單名稱"
                                        className="w-full rounded-lg border border-[#f3d5e4] px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-pink-300" />
                                    <div className="flex gap-1">
                                        <button onClick={handleCreateList} disabled={savingList}
                                            className="flex-1 rounded-lg bg-pink-500 py-1 text-xs font-semibold text-white hover:bg-pink-600 disabled:opacity-50 transition">
                                            {savingList ? "…" : "建立"}
                                        </button>
                                        <button onClick={() => { setCreatingList(false); setNewListName(""); }}
                                            className="flex-1 rounded-lg border border-[#f3d5e4] py-1 text-xs text-[#6b5462] hover:bg-pink-50 transition">
                                            {bmStr.cancel}
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button onClick={() => setCreatingList(true)}
                                    className="flex w-full items-center gap-1 text-xs text-[#a48a99] hover:text-pink-600 transition">
                                    <PlaylistAddIcon fontSize="small" />
                                    {bmStr.createList}
                                </button>
                            )}
                        </div>
                    </div>
                </aside>

                {/* ── 右側：書籍列表 */}
                <main className="flex-1 min-w-0">
                    {/* 書單詳情與管理卡片（僅在選取自訂書單時顯示，桌動皆宜） */}
                    {activeListId && activeListId !== "all" && activeListId !== "uncategorized" && (() => {
                        const activeList = lists.find((l) => l.id === activeListId);
                        if (!activeList) return null;
                        return (
                            <div className="mb-6 rounded-2xl border border-[#f3d5e4] bg-white p-5 shadow-sm">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-pink-50">
                                    <div className="flex items-center gap-3">
                                        {editingNameId === activeList.id ? (
                                            <div className="flex items-center gap-2">
                                                <input
                                                    autoFocus
                                                    value={nameValue}
                                                    onChange={(e) => setNameValue(e.target.value)}
                                                    onKeyDown={(e) => {
                                                        if (e.key === "Enter") handleSaveName(activeList.id);
                                                        if (e.key === "Escape") setEditingNameId(null);
                                                    }}
                                                    className="rounded-lg border border-[#f3d5e4] px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-pink-300 w-48"
                                                />
                                                <button onClick={() => handleSaveName(activeList.id)} disabled={savingName} className="text-xs font-semibold text-pink-600 hover:text-pink-700">
                                                    {savingName ? "儲存中..." : "儲存"}
                                                </button>
                                                <button onClick={() => setEditingNameId(null)} className="text-xs text-[#a48a99] hover:text-[#6b5462]">
                                                    取消
                                                </button>
                                            </div>
                                        ) : (
                                            <div className="group flex items-center gap-2">
                                                <h2 className="text-xl font-bold text-[#2d1c26]">{activeList.name}</h2>
                                                <button 
                                                    onClick={() => { setEditingNameId(activeList.id); setNameValue(activeList.name); }}
                                                    className="opacity-0 group-hover:opacity-100 p-1 text-[#a48a99] hover:text-pink-600 transition"
                                                >
                                                    <EditRoundedIcon style={{ fontSize: 16 }} />
                                                </button>
                                            </div>
                                        )}
                                        {activeList.is_public ? (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-700 border border-green-100">
                                                <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
                                                {bmStr.publicBadge}
                                            </span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-pink-50/50 px-2.5 py-0.5 text-xs font-medium text-pink-700 border border-pink-100">
                                                <span className="w-1.5 h-1.5 rounded-full bg-pink-400" />
                                                {bmStr.privateBadge}
                                            </span>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <button
                                            onClick={() => handleTogglePublic(activeList)}
                                            className="inline-flex items-center gap-1 rounded-xl border border-pink-100 bg-white px-3 py-1.5 text-xs font-semibold text-pink-700 hover:bg-pink-50 hover:border-pink-200 transition"
                                        >
                                            {activeList.is_public ? (
                                                <>
                                                    <LockIcon style={{ fontSize: 14 }} />
                                                    {bmStr.setPrivate}
                                                </>
                                            ) : (
                                                <>
                                                    <LockOpenIcon style={{ fontSize: 14 }} />
                                                    {bmStr.setPublic}
                                                </>
                                            )}
                                        </button>
                                        {activeList.is_public && (
                                            <button
                                                onClick={() => handleCopyLink(activeList.share_slug)}
                                                className="inline-flex items-center gap-1 rounded-xl border border-pink-100 bg-white px-3 py-1.5 text-xs font-semibold text-pink-700 hover:bg-pink-50 hover:border-pink-200 transition"
                                            >
                                                <ShareIcon style={{ fontSize: 14 }} />
                                                {bmStr.copyLink}
                                            </button>
                                        )}
                                        <button
                                            onClick={() => handleDeleteList(activeList.id)}
                                            className="inline-flex items-center gap-1 rounded-xl border border-rose-100 bg-rose-50/20 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition"
                                        >
                                            <DeleteOutlineIcon style={{ fontSize: 14 }} />
                                            {bmStr.deleteList}
                                        </button>
                                    </div>
                                </div>

                                <div className="mt-4">
                                    <p className="text-xs font-bold text-[#8c7382] mb-1">{bmStr.listDescription}</p>
                                    {editingDescId === activeList.id ? (
                                        <div className="flex flex-col gap-2">
                                            <textarea
                                                autoFocus
                                                value={descValue}
                                                onChange={(e) => setDescValue(e.target.value)}
                                                rows={3}
                                                placeholder={bmStr.descPlaceholder}
                                                className="w-full resize-none rounded-xl border border-[#f3d5e4] px-3 py-2 text-sm text-[#2d1c26] focus:outline-none focus:ring-1 focus:ring-pink-300"
                                            />
                                            <div className="flex gap-2 justify-end">
                                                <button
                                                    onClick={() => handleSaveDescription(activeList.id)}
                                                    disabled={savingDesc}
                                                    className="rounded-xl bg-pink-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-pink-600 disabled:opacity-50 transition"
                                                >
                                                    {savingDesc ? bmStr.saving : bmStr.save}
                                                </button>
                                                <button
                                                    onClick={() => setEditingDescId(null)}
                                                    className="rounded-xl border border-[#f3d5e4] px-4 py-1.5 text-xs text-[#6b5462] hover:bg-pink-50 transition"
                                                >
                                                    {bmStr.cancel}
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => {
                                                setEditingDescId(activeList.id);
                                                setDescValue(activeList.description ?? "");
                                            }}
                                            className="w-full text-left text-sm text-[#6b5462] hover:text-pink-600 transition leading-relaxed py-2 px-3 border border-dashed border-pink-100 hover:border-pink-300 rounded-xl bg-pink-50/10 hover:bg-pink-50/20"
                                        >
                                            {activeList.description || `＋ 點此${bmStr.createList}描述（可介紹這個書單的收錄標準或閱讀心得）`}
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })()}

                    {/* Filter 搜尋欄 */}
                    <div className="mb-4 flex items-center gap-2">
                        <div className="relative flex-1">
                            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-[#c9a8b8] pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                                type="text"
                                value={filterQuery}
                                onChange={(e) => setFilterQuery(e.target.value)}
                                placeholder={bmStr.searchPlaceholder}
                                className="w-full rounded-xl border border-[#f3d5e4] bg-white pl-9 pr-8 py-2 text-sm text-[#2d1c26] placeholder:text-[#c9a8b8] focus:outline-none focus:ring-1 focus:ring-pink-300 shadow-sm"
                            />
                            {filterQuery && (
                                <button
                                    onClick={() => setFilterQuery("")}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c9a8b8] hover:text-pink-500 transition">
                                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </svg>
                                </button>
                            )}
                        </div>
                        {filterQuery && (
                            <span className="text-xs text-[#a48a99] whitespace-nowrap shrink-0">
                                {bmStr.searchResults(displayedBooks.length)}
                            </span>
                        )}
                    </div>

                    {displayedBooks.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-[#f3d5e4] bg-white p-12 text-center shadow-sm">
                            {filterQuery ? (
                                <>
                                    <p className="text-[#a48a99] text-sm mb-2">{bmStr.searchNoResult(filterQuery)}</p>
                                    <button onClick={() => setFilterQuery("")}
                                        className="text-xs text-pink-500 hover:text-pink-700 transition">{bmStr.clearSearch}</button>
                                </>
                            ) : (
                                <>
                                    <p className="text-[#a48a99] text-sm mb-4">
                                        {activeListId === "all" ? bmStr.noBooks.all : bmStr.noBooks.list}
                                    </p>
                                    <Link href="/worklist"
                                        className="inline-flex rounded-full bg-pink-500 px-6 py-2 text-sm font-semibold text-white shadow-sm hover:bg-pink-600 transition">
                                        {bmStr.exploreBooks}
                                    </Link>
                                </>
                            )}
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2" ref={dropdownRef}>
                            {displayedBooks.map((book) => (
                                <div key={book.userBookId}
                                    className="relative rounded-2xl border border-[#f3d5e4] bg-white shadow-sm hover:border-pink-300 hover:shadow-md transition duration-200 group overflow-visible">

                                    <Link href={`/books/${book.isbn}`} className="flex gap-4 p-4 pb-2">
                                        {/* 封面 */}
                                        <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-pink-100 bg-pink-50/30 shadow-inner">
                                            {book.imageUrl ? (
                                                <img src={book.imageUrl} alt={book.title}
                                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center text-xs text-[#a48a99]">{bmStr.noCover}</div>
                                            )}
                                        </div>

                                        {/* 書籍資訊 */}
                                        <div className="flex flex-col justify-between min-w-0 flex-1 py-1 pr-16">
                                            <div className="space-y-1">
                                                <h2 className="font-bold text-sm sm:text-base text-[#2d1c26] group-hover:text-pink-600 transition line-clamp-2 break-words">
                                                    {book.title}
                                                </h2>
                                                <p className="text-xs sm:text-sm text-[#6b5462] truncate break-words">{bmStr.author(book.author || "—")}</p>
                                                <p className="text-[10px] sm:text-xs text-[#a48a99]">
                                                    {bmStr.bookmarkedAt(formatDate(book.bookmarkedAt))}
                                                </p>
                                            </div>

                                            {/* 書單標籤（多個）*/}
                                            {book.listNames.length > 0 && (
                                                <div className="flex flex-wrap gap-1 mt-2">
                                                    {book.listNames.map((name, i) => (
                                                        <span key={i}
                                                            className="rounded-full bg-pink-50 border border-pink-100 px-2 py-0.5 text-[10px] font-semibold text-pink-600">
                                                            {name}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </Link>

                                    {/* 備註區 */}
                                    <div className="px-4 pb-3">
                                        {editingNoteId === book.userBookId ? (
                                            <div className="flex flex-col gap-1.5">
                                                <textarea ref={noteRef} value={noteValue}
                                                    onChange={(e) => setNoteValue(e.target.value)}
                                                    rows={2} placeholder={bmStr.notePlaceholder}
                                                    className="w-full resize-none rounded-lg border border-[#f3d5e4] px-3 py-2 text-sm text-[#2d1c26] focus:outline-none focus:ring-1 focus:ring-pink-300" />
                                                <div className="flex gap-1.5 justify-end">
                                                    <button onClick={() => handleSaveNote(book.userBookId)}
                                                        disabled={savingNote}
                                                        className="flex items-center gap-1 rounded-lg bg-pink-500 px-3 py-1 text-xs font-semibold text-white hover:bg-pink-600 disabled:opacity-50 transition">
                                                        <CheckIcon style={{ fontSize: 13 }} />{bmStr.save}
                                                    </button>
                                                    <button onClick={() => setEditingNoteId(null)}
                                                        className="rounded-lg border border-[#f3d5e4] px-3 py-1 text-xs text-[#6b5462] hover:bg-pink-50 transition">
                                                        {bmStr.cancel}
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <button onClick={() => { setEditingNoteId(book.userBookId); setNoteValue(book.note); }}
                                                className="w-full text-left rounded-lg border border-dashed border-[#f3d5e4] px-3 py-2 text-xs text-[#a48a99] hover:border-pink-300 hover:bg-pink-50/50 transition">
                                                {book.note || bmStr.addNote}
                                            </button>
                                        )}
                                    </div>

                                    {/* 右上角操作按鈕 */}
                                    <div className="absolute right-3 top-3 flex items-center gap-1 z-10">
                                        {/* 管理書單（多選 checkbox dropdown）*/}
                                        <div className="relative">
                                            <button
                                                onClick={(e) => {
                                                    e.preventDefault();
                                                    setManagingBookId(managingBookId === book.userBookId ? null : book.userBookId);
                                                }}
                                                title={bmStr.manageList}
                                                className={`h-7 w-7 flex items-center justify-center rounded-full border shadow-sm transition hover:scale-110 duration-200 ${book.listIds.length > 0
                                                    ? "border-pink-300 bg-pink-50 text-pink-600"
                                                    : "border-pink-100 bg-white text-[#a48a99] hover:text-pink-600 hover:border-pink-200"
                                                    }`}
                                            >
                                                <PlaylistAddIcon style={{ fontSize: 14 }} />
                                            </button>

                                            {/* 書單 Checkbox Dropdown */}
                                            {managingBookId === book.userBookId && (
                                                <div className="absolute right-0 top-8 z-30 w-48 rounded-xl border border-[#f3d5e4] bg-white shadow-xl overflow-hidden">
                                                    <div className="px-3 py-2 text-[10px] text-[#a48a99] font-semibold uppercase tracking-wide border-b border-[#f3d5e4] bg-pink-50/50">
                                                        {bmStr.addToList}
                                                    </div>
                                                    {lists.length === 0 ? (
                                                        <div className="px-3 py-3 text-xs text-[#a48a99]">{bmStr.noLists}</div>
                                                    ) : (
                                                        lists.map((l) => {
                                                            const inList = book.listIds.includes(l.id);
                                                            const isToggling = togglingListId === l.id;
                                                            return (
                                                                <button key={l.id}
                                                                    onClick={() => handleToggleList(book.userBookId, l.id, l.name)}
                                                                    disabled={isToggling}
                                                                    className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm hover:bg-pink-50 transition disabled:opacity-50">
                                                                    <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition ${inList ? "bg-pink-500 border-pink-500" : "border-[#d7dee7]"
                                                                        }`}>
                                                                        {inList && <CheckIcon style={{ fontSize: 11, color: "white" }} />}
                                                                    </span>
                                                                    <span className={`truncate ${inList ? "text-pink-700 font-semibold" : "text-[#2d1c26]"}`}>
                                                                        {l.name}
                                                                    </span>
                                                                </button>
                                                            );
                                                        })
                                                    )}
                                                    <div className="border-t border-[#f3d5e4] px-3 py-2">
                                                        <button onClick={() => { setManagingBookId(null); setCreatingList(true); }}
                                                            className="flex items-center gap-1 text-xs text-pink-500 hover:text-pink-700 transition">
                                                            <AddIcon style={{ fontSize: 14 }} />
                                                            {bmStr.createList}
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* 移除收藏 */}
                                        <button type="button" onClick={(e) => handleRemove(e, book.id)}
                                            title={bmStr.removeBookmark}
                                            className="h-7 w-7 flex items-center justify-center rounded-full border border-pink-100 bg-white text-[#a48a99] hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50 shadow-sm transition hover:scale-110 duration-200">
                                            <DeleteRoundedIcon style={{ fontSize: 14 }} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
