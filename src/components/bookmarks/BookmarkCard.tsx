"use client";

import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import { bookPath } from "@/lib/bookUrl";
import { useState } from "react";
import Link from "next/link";
import { IconCheck, IconTrash } from "@tabler/icons-react";
import BookListMenu from "./BookListMenu";
import type { BookList, BookmarkedBook } from "./types";
import { bookmarks as bmStr } from "@/lib/strings";
import { MAX_BOOKMARK_NOTE_LENGTH } from "@/lib/bookmarkConfig";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import IconButton from "@/components/ui/IconButton";
import { inputClass } from "@/components/ui/fieldStyles";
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
            <Link href={bookPath(book) ?? "/worklist"} className="flex gap-4 p-4 pb-2">
                {/* 封面 */}
                <div className="h-28 w-20 shrink-0 overflow-hidden rounded-lg border border-pink-100 bg-pink-50/30 shadow-inner">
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
                                <Chip key={book.listIds[i] ?? i} size="xs">
                                    {name}
                                </Chip>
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
                            maxLength={MAX_BOOKMARK_NOTE_LENGTH}
                            rows={2}
                            placeholder={bmStr.notePlaceholder}
                            className={inputClass({ className: "resize-none" })}
                        />
                        <p className={`text-right text-[10px] ${noteValue.length > MAX_BOOKMARK_NOTE_LENGTH ? "text-red-500" : "text-brand-soft"}`}>
                            {bmStr.noteCount(noteValue.length, MAX_BOOKMARK_NOTE_LENGTH)}
                        </p>
                        <div className="flex gap-1.5 justify-end">
                            <Button variant="primary" onClick={saveNote} loading={savingNote} disabled={noteValue.length > MAX_BOOKMARK_NOTE_LENGTH} icon={<IconCheck size={13} />}>
                                {bmStr.save}
                            </Button>
                            <Button onClick={() => setEditingNote(false)}>{bmStr.cancel}</Button>
                        </div>
                    </div>
                ) : (
                    <button
                        onClick={() => {
                            setEditingNote(true);
                            setNoteValue(book.note);
                        }}
                        className="w-full text-left rounded-xl border border-dashed border-brand-border px-3 py-2 text-xs text-brand-soft hover:border-pink-300 hover:bg-pink-50/50 transition"
                    >
                        {book.note || bmStr.addNote}
                    </button>
                )}
            </div>

            {/* 右上角操作按鈕 */}
            <div className="absolute right-3 top-3 flex items-center gap-1 z-10">
                <BookListMenu book={book} lists={lists} onToggle={onToggleList} onCreateList={onCreateList} />
                <IconButton label={bmStr.removeBookmark} tone="danger" onClick={remove} loading={removing}>
                    <IconTrash size={14} />
                </IconButton>
            </div>
        </div>
    );
}
