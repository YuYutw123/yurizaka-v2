"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import { IconArrowLeft, IconSearch } from "@tabler/icons-react";
import { useBookmarks } from "@/components/bookmarks/useBookmarks";
import ListPicker from "@/components/bookmarks/ListPicker";
import ActiveListPanel from "@/components/bookmarks/ActiveListPanel";
import BookmarkFilter from "@/components/bookmarks/BookmarkFilter";
import BookmarkCard from "@/components/bookmarks/BookmarkCard";
import type { ActiveListId, BookList, BookmarkedBook } from "@/components/bookmarks/types";
import { bookmarks as bmStr } from "@/lib/strings";

export default function BookmarksPage() {
    const { bookmarks, lists, loading, removeBookmark, saveNote, createList, deleteList, updateList, toggleBookInList } = useBookmarks();
    const [activeListId, setActiveListId] = useState<ActiveListId>("all");
    const [filterQuery, setFilterQuery] = useState("");
    const [creatingList, setCreatingList] = useState(false);

    const uncategorizedCount = bookmarks.filter((b) => b.listIds.length === 0).length;
    const activeList = lists.find((l) => l.id === activeListId) ?? null;

    const baseBooks =
        activeListId === "all"
            ? bookmarks
            : activeListId === "uncategorized"
              ? bookmarks.filter((b) => b.listIds.length === 0)
              : bookmarks.filter((b) => b.listIds.includes(activeListId));

    const query = filterQuery.trim().toLowerCase();
    const displayedBooks = query
        ? baseBooks.filter((b) => b.title.toLowerCase().includes(query) || (b.author ?? "").toLowerCase().includes(query))
        : baseBooks;

    const handleRemove = async (book: BookmarkedBook) => {
        if (book.listIds.length > 0) {
            alert(bmStr.removeFromListsFirst);
            return;
        }
        if (!confirm(bmStr.removeConfirm)) return;
        if (!(await removeBookmark(book.id))) alert(bmStr.removeFailed);
    };

    const handleDeleteList = async (list: BookList) => {
        if (!confirm(bmStr.deleteListConfirm)) return;
        if ((await deleteList(list.id)) && activeListId === list.id) setActiveListId("all");
    };

    const handleTogglePublic = async (list: BookList) => {
        await updateList(list.id, { is_public: !list.is_public });
    };

    const handleCopyLink = (list: BookList) => {
        const url = `${window.location.origin}/booklist/${list.share_slug}`;
        navigator.clipboard.writeText(url).then(() => alert(bmStr.copyLinkSuccess));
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
            <div className="mb-6 flex flex-col gap-3 border-b border-brand-border pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-brand-text">{bmStr.pageTitle}</h1>
                        <p className="mt-1 text-sm text-[#8c7382]">{bmStr.pageSubtitle}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {/* 作品列表會自動還原上次的搜尋條件與頁碼 */}
                        <Button href="/worklist" icon={<IconArrowLeft size={14} />}>
                            {bmStr.backToBooks}
                        </Button>
                        <Button href="/explore" icon={<IconSearch size={14} />}>
                            {bmStr.exploreSearch}
                        </Button>
                        <Chip>{bmStr.totalCount(bookmarks.length)}</Chip>
                    </div>
                </div>
            </div>

            <div className="flex flex-col md:flex-row gap-6">
                <ListPicker
                    lists={lists}
                    activeListId={activeListId}
                    totalCount={bookmarks.length}
                    uncategorizedCount={uncategorizedCount}
                    creatingList={creatingList}
                    onCreatingListChange={setCreatingList}
                    onSelect={setActiveListId}
                    onCreate={createList}
                    onTogglePublic={handleTogglePublic}
                    onCopyLink={handleCopyLink}
                    onDelete={handleDeleteList}
                />

                <main className="flex-1 min-w-0">
                    {activeList && (
                        <ActiveListPanel
                            key={activeList.id}
                            list={activeList}
                            onRename={(name) => updateList(activeList.id, { name })}
                            onSaveDescription={(description) => updateList(activeList.id, { description })}
                            onTogglePublic={() => handleTogglePublic(activeList)}
                            onCopyLink={() => handleCopyLink(activeList)}
                            onDelete={() => handleDeleteList(activeList)}
                        />
                    )}

                    <BookmarkFilter query={filterQuery} resultCount={displayedBooks.length} onChange={setFilterQuery} />

                    {displayedBooks.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-brand-border bg-white p-12 text-center shadow-sm">
                            {filterQuery ? (
                                <>
                                    <p className="text-brand-soft text-sm mb-2">{bmStr.searchNoResult(filterQuery)}</p>
                                    <Button variant="ghost" onClick={() => setFilterQuery("")}>
                                        {bmStr.clearSearch}
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <p className="text-brand-soft text-sm mb-4">
                                        {activeListId === "all" ? bmStr.noBooks.all : bmStr.noBooks.list}
                                    </p>
                                    <Button href="/worklist" variant="primary" size="sm">
                                        {bmStr.exploreBooks}
                                    </Button>
                                </>
                            )}
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2">
                            {displayedBooks.map((book) => (
                                <BookmarkCard
                                    key={book.userBookId}
                                    book={book}
                                    lists={lists}
                                    onSaveNote={(note) => saveNote(book.userBookId, note)}
                                    onToggleList={(list) => toggleBookInList(book.userBookId, list)}
                                    onRemove={() => handleRemove(book)}
                                    onCreateList={() => setCreatingList(true)}
                                />
                            ))}
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
}
