"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { IconCheck, IconPlus, IconSearch, IconSend, IconX } from "@tabler/icons-react";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import IconButton from "@/components/ui/IconButton";
import { inputClass } from "@/components/ui/fieldStyles";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import { votes as voteStr } from "@/lib/strings";
import { MAX_NOTE_LENGTH } from "@/lib/voteConfig";
import type { VoteBook } from "@/types/vote";
import VoteBookItem from "./VoteBookItem";

type VoteBallotProps = {
    campaignId: string;
    voteLimit: number;
};

const SEARCH_LIMIT = 8;
const SEARCH_DEBOUNCE_MS = 300;

type SearchState = { status: "idle" | "loading" | "done" | "error"; books: VoteBook[] };

/** 投票區：搜尋站內書籍加入選票，確認後送出（送出後不可修改） */
export default function VoteBallot({ campaignId, voteLimit }: VoteBallotProps) {
    const router = useRouter();
    const dialog = useCustomDialog();
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState<SearchState>({ status: "idle", books: [] });
    const [selected, setSelected] = useState<VoteBook[]>([]);
    /** 各書的備註，以書籍 ID 為 key */
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const keyword = query.trim();
    const full = selected.length >= voteLimit;

    // 輸入停頓後才搜尋；關鍵字改變時取消上一次請求，避免舊結果蓋掉新結果
    useEffect(() => {
        if (!keyword) {
            setSearch({ status: "idle", books: [] });
            return;
        }
        const controller = new AbortController();
        setSearch((prev) => ({ status: "loading", books: prev.books }));
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/api/books?search=${encodeURIComponent(keyword)}&limit=${SEARCH_LIMIT}`, { signal: controller.signal });
                if (!res.ok) throw new Error(String(res.status));
                const data = (await res.json()) as { books?: VoteBook[] };
                setSearch({ status: "done", books: data.books ?? [] });
            } catch {
                if (!controller.signal.aborted) setSearch({ status: "error", books: [] });
            }
        }, SEARCH_DEBOUNCE_MS);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [keyword]);

    const add = (book: VoteBook) => {
        setError(null);
        setSelected((prev) => (prev.length >= voteLimit || prev.some((b) => b.id === book.id) ? prev : [...prev, book]));
    };
    const remove = (bookId: string) => {
        setError(null);
        setSelected((prev) => prev.filter((b) => b.id !== bookId));
    };

    const submit = async () => {
        if (selected.length === 0 || submitting) return;
        if (!(await dialog.confirm(voteStr.confirmMessage(selected.length), voteStr.confirmTitle))) return;

        setSubmitting(true);
        setError(null);
        try {
            const res = await fetch(`/api/votes/${campaignId}`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ items: selected.map((b) => ({ bookId: b.id, note: notes[b.id] ?? "" })) }),
            });
            if (res.ok || res.status === 409) {
                // 409：已投過或活動狀態改變，重新整理讓頁面顯示最新狀態
                if (!res.ok) {
                    const data = (await res.json().catch(() => null)) as { message?: string } | null;
                    await dialog.alert(data?.message ?? voteStr.submitFailed);
                }
                router.refresh();
                return;
            }
            const data = (await res.json().catch(() => null)) as { message?: string } | null;
            setError(data?.message ?? voteStr.submitFailed);
        } catch {
            setError(voteStr.submitFailed);
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {/* 搜尋 */}
            <div className="rounded-2xl border border-brand-border bg-white p-4 shadow-sm">
                <div className="relative">
                    <IconSearch size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-brand-soft" />
                    <input
                        type="search"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder={voteStr.searchPlaceholder}
                        aria-label={voteStr.searchPlaceholder}
                        disabled={submitting}
                        className={inputClass({ icon: "left" })}
                    />
                </div>

                <div className="mt-3" aria-live="polite">
                    {search.status === "idle" && <p className="py-6 text-center text-xs text-brand-soft">{voteStr.searchHint}</p>}
                    {search.status === "error" && <p className="py-6 text-center text-xs text-rose-600">{voteStr.searchFailed}</p>}
                    {search.status === "loading" && search.books.length === 0 && (
                        <p className="py-6 text-center text-xs text-brand-soft">{voteStr.searching}</p>
                    )}
                    {search.status === "done" && search.books.length === 0 && (
                        <p className="py-6 text-center text-xs text-brand-soft">{voteStr.searchEmpty}</p>
                    )}
                    {search.books.length > 0 && (
                        <ul className={`divide-y divide-brand-line transition-opacity ${search.status === "loading" ? "opacity-50" : ""}`}>
                            {search.books.map((book) => {
                                const picked = selected.some((b) => b.id === book.id);
                                return (
                                    <li key={book.id} className="py-2.5">
                                        <VoteBookItem
                                            book={book}
                                            linked={false}
                                            trailing={
                                                <IconButton
                                                    label={picked ? voteStr.added : full ? voteStr.limitReached(voteLimit) : voteStr.add}
                                                    tone={picked ? "active" : "secondary"}
                                                    disabled={picked || full || submitting}
                                                    onClick={() => add(book)}
                                                >
                                                    {picked ? <IconCheck size={16} /> : <IconPlus size={16} />}
                                                </IconButton>
                                            }
                                        />
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            </div>

            {/* 選票 */}
            <div className="flex flex-col rounded-2xl border border-brand-border bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-brand-text">{voteStr.selectedTitle}</h3>
                    <Chip tone={full ? "pink" : "neutral"}>{voteStr.selectedCount(selected.length, voteLimit)}</Chip>
                </div>

                {selected.length === 0 ? (
                    <p className="flex-1 py-6 text-center text-xs text-brand-soft">{voteStr.selectedEmpty}</p>
                ) : (
                    <ul className="mt-1 flex-1 divide-y divide-brand-line">
                        {selected.map((book) => (
                            <li key={book.id} className="py-2.5">
                                <VoteBookItem
                                    book={book}
                                    linked={false}
                                    trailing={
                                        <IconButton label={voteStr.remove} tone="danger" disabled={submitting} onClick={() => remove(book.id)}>
                                            <IconX size={16} />
                                        </IconButton>
                                    }
                                />
                                <textarea
                                    value={notes[book.id] ?? ""}
                                    onChange={(e) => setNotes((prev) => ({ ...prev, [book.id]: e.target.value }))}
                                    maxLength={MAX_NOTE_LENGTH}
                                    rows={2}
                                    placeholder={voteStr.notePlaceholder}
                                    aria-label={voteStr.noteLabel(book.title || voteStr.unknownBook)}
                                    disabled={submitting}
                                    className={inputClass({ size: "xs", className: "mt-2 resize-y" })}
                                />
                                <p className="mt-0.5 text-right text-[10px] text-brand-soft">
                                    {voteStr.noteCount((notes[book.id] ?? "").length, MAX_NOTE_LENGTH)}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}

                {full && <p className="mt-2 text-xs text-brand-soft">{voteStr.limitReached(voteLimit)}</p>}
                {error && (
                    <p role="alert" className="mt-2 text-xs text-rose-600">
                        {error}
                    </p>
                )}

                <div className="mt-3 border-t border-brand-line pt-3">
                    <Button
                        variant="primary"
                        size="sm"
                        fullWidth
                        icon={<IconSend size={16} />}
                        loading={submitting}
                        disabled={selected.length === 0}
                        onClick={submit}
                    >
                        {voteStr.submit}
                    </Button>
                    <p className="mt-2 text-center text-xs text-brand-soft">{voteStr.noModifyRule}</p>
                </div>
            </div>
        </div>
    );
}
