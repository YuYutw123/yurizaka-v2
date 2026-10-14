"use client";

import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import { useState } from "react";
import Link from "next/link";
import { IconCheck, IconTrash } from "@tabler/icons-react";
import BookListMenu from "./BookListMenu";
import type { BookList, BookmarkedBook } from "./types";
import { bookmarks as bmStr } from "@/lib/strings";
import { formatDate } from "@/lib/utils";

type BookmarkCardProps = {
    book: BookmarkedBook;
    lists: BookList[];
    onSaveNote: (note: string) => Promise<void>;
    onToggleList: (list: BookList) => Promise<void>;
    onRemove: () => Promise<void>;
    onCreateList: () => void;
};

export default function BookmarkCard({ book, lists, onSaveNote, onToggleList, onRemove, onCreateList }: BookmarkCardProps) {
    const [editingNote, setEditingNote] = useState(false);
    const [noteValue, setNoteValue] = useState("");
    const [savingNote, setSavingNote] = useState(false);
    const [removing, setRemoving] = useState(false);

    const saveNote = async () => {
        setSavingNote(true);
        try {
            await onSaveNote(noteValue);
            setEditingNote(false);
        } finally {
            setSavingNote(false);
        }
    };

    const remove = async () => {
        setRemoving(true);
        try {
            await onRemove();
        } finally {
            setRemoving(false);
        }
    };

    return (
        <div className="relative rounded-2xl border border-brand-border bg-white shadow-sm hover:border-pink-300 hover:shadow-md transition duration-200 group overflow-visible">
            <Link href={`/books/${book.isbn}`} className="flex gap-4 p-4 pb-2">
                {/* 封面 */}
                <div className="h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-pink-100 bg-pink-50/30 shadow-inner">
                    {book.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={book.imageUrl} alt={book.title} className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
                    ) : (
                        <BookCoverPlaceholder size="sm" bordered={false} />
                    )}
                </div>

                {/* 書籍資訊 */}
                <div className="flex flex-col justify-between min-w-0 flex-1 py-1 pr-16">
                    <div className="space-y-1">
                        <h2 className="font-bold text-sm sm:text-base text-brand-text group-hover:text-pink-600 transition line-clamp-2 break-words">
                            {book.title}
                        </h2>
                        <p className="text-xs sm:text-sm text-brand-muted truncate break-words">{bmStr.author(book.author || "—")}</p>
                        <p className="text-[10px] sm:text-xs text-brand-soft">{bmStr.bookmarkedAt(formatDate(book.bookmarkedAt))}</p>
                    </div>

                    {book.listNames.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-2">
                            {book.listNames.map((name, i) => (
                                <span
                                    key={book.listIds[i] ?? i}
                                    className="rounded-full bg-pink-50 border border-pink-100 px-2 py-0.5 text-[10px] font-semibold text-pink-600"
                                >
                                    {name}
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            </Link>

            {/* 備註區 */}
            <div className="px-4 pb-3">
                {editingNote ? (
                    <div className="flex flex-col gap-1.5">
                        <textarea
                            autoFocus
                            value={noteValue}
                            onChange={(e) => setNoteValue(e.target.value)}
                            rows={2}
                            placeholder={bmStr.notePlaceholder}
                            className="w-full resize-none rounded-lg border border-brand-border px-3 py-2 text-sm text-brand-text focus:outline-none focus:ring-1 focus:ring-pink-300"
                        />
                        <div className="flex gap-1.5 justify-end">
                            <button
                                onClick={saveNote}
                                disabled={savingNote}
                                className="flex items-center gap-1 rounded-lg bg-pink-500 px-3 py-1 text-xs font-semibold text-white hover:bg-pink-600 disabled:opacity-50 transition"
                            >
                                <IconCheck size={13} />
                                {savingNote ? bmStr.saving : bmStr.save}
                            </button>
                            <button
                                onClick={() => setEditingNote(false)}
                                className="rounded-lg border border-brand-border px-3 py-1 text-xs text-brand-muted hover:bg-pink-50 transition"
                            >
                                {bmStr.cancel}
                            </button>
                        </div>
                    </div>
                ) : (
                    <button
                        onClick={() => {
                            setEditingNote(true);
                            setNoteValue(book.note);
                        }}
                        className="w-full text-left rounded-lg border border-dashed border-brand-border px-3 py-2 text-xs text-brand-soft hover:border-pink-300 hover:bg-pink-50/50 transition"
                    >
                        {book.note || bmStr.addNote}
                    </button>
                )}
            </div>

            {/* 右上角操作按鈕 */}
            <div className="absolute right-3 top-3 flex items-center gap-1 z-10">
                <BookListMenu book={book} lists={lists} onToggle={onToggleList} onCreateList={onCreateList} />
                <button
                    type="button"
                    onClick={remove}
                    disabled={removing}
                    title={bmStr.removeBookmark}
                    className="h-7 w-7 flex items-center justify-center rounded-full border border-pink-100 bg-white text-brand-soft hover:text-rose-500 hover:border-rose-200 hover:bg-rose-50 shadow-sm transition hover:scale-110 duration-200 disabled:opacity-50"
                >
                    <IconTrash size={14} />
                </button>
            </div>
        </div>
    );
}
