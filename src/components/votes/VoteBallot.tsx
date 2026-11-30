"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { IconCheck, IconPlus, IconSearch, IconSend, IconX } from "@tabler/icons-react";
import Button from "@/components/ui/Button";
import Chip, { ToggleChip } from "@/components/ui/Chip";
import IconButton from "@/components/ui/IconButton";
import { inputClass } from "@/components/ui/fieldStyles";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import { votes as voteStr } from "@/lib/strings";
import { MAX_NOTE_LENGTH } from "@/lib/voteConfig";
import type { VoteBook, VoteBookType } from "@/types/vote";
import VoteBookItem from "./VoteBookItem";

type VoteBallotProps = {
    campaignId: string;
    voteLimit: number;
    /** 可以選的書籍分類：活動有限制時是允許的分類，否則是全部分類 */
    bookTypes: VoteBookType[];
    /** 活動是否限制了可投票的分類；限制時搜尋結果只會出現這些分類的書 */
    restricted: boolean;
};

/** 每次載入幾本（搜尋結果與分類清單共用），其餘按「載入更多」 */
const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 300;

type SearchState = {
    /** idle：沒有關鍵字也沒選分類；loading：載入第一頁；more：載入下一頁 */
    status: "idle" | "loading" | "more" | "done" | "error";
    books: VoteBook[];
    total: number;
    page: number;
};
const IDLE: SearchState = { status: "idle", books: [], total: 0, page: 0 };

async function fetchBooks(keyword: string, typeIds: string[], page: number, signal: AbortSignal): Promise<{ books: VoteBook[]; total: number }> {
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), page: String(page) });
    if (keyword) params.set("search", keyword);
    if (typeIds.length > 0) params.set("typeIds", typeIds.join(","));
    // 只選分類、沒有關鍵字時依書名排序，方便瀏覽
    if (!keyword) params.set("sort", "title-asc");
    const res = await fetch(`/api/books?${params}`, { signal });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { books?: VoteBook[]; total?: number };
    return { books: data.books ?? [], total: Number(data.total) || 0 };
}

/** 投票區：搜尋站內書籍或依分類瀏覽，加入選票，確認後送出（送出後不可修改） */
export default function VoteBallot({ campaignId, voteLimit, bookTypes, restricted }: VoteBallotProps) {
    const router = useRouter();
    const dialog = useCustomDialog();
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState<SearchState>(IDLE);
    /** 目前選的分類 ID；null 代表沒有選（活動有限制時等於所有允許的分類） */
    const [bookType, setBookType] = useState<string | null>(null);
    /** 進行中的清單請求，換條件或載入下一頁時取消前一個 */
    const requestRef = useRef<AbortController | null>(null);
    const [selected, setSelected] = useState<VoteBook[]>([]);
    /** 各書的備註，以書籍 ID 為 key */
    const [notes, setNotes] = useState<Record<string, string>>({});
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const keyword = query.trim();
    const full = selected.length >= voteLimit;

    // 送給書籍 API 的分類篩選：選了分類就只查那一個；沒選但活動有限制時查所有允許的分類
    const allowedIds = restricted ? bookTypes.map((t) => t.id).join(",") : "";
    const typeFilter = bookType ?? allowedIds;

    // 關鍵字或分類改變時重新載入第一頁；輸入停頓後才送出，並取消上一次請求，避免舊結果蓋掉新結果
    useEffect(() => {
        requestRef.current?.abort();
        if (!keyword && !bookType) {
            setSearch(IDLE);
            return;
        }
        const controller = new AbortController();
        requestRef.current = controller;
        setSearch((prev) => ({ ...prev, status: "loading" }));
        const timer = setTimeout(
            async () => {
                try {
                    const { books, total } = await fetchBooks(keyword, typeFilter ? typeFilter.split(",") : [], 1, controller.signal);
                    setSearch({ status: "done", books, total, page: 1 });
                } catch {
                    if (!controller.signal.aborted) setSearch({ ...IDLE, status: "error" });
                }
            },
            keyword ? SEARCH_DEBOUNCE_MS : 0,
        );
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [keyword, bookType, typeFilter]);

    const loadMore = useCallback(async () => {
        if (search.status !== "done") return;
        const controller = new AbortController();
        requestRef.current = controller;
        const nextPage = search.page + 1;
        setSearch((prev) => ({ ...prev, status: "more" }));
        try {
            const { books, total } = await fetchBooks(keyword, typeFilter ? typeFilter.split(",") : [], nextPage, controller.signal);
            setSearch((prev) => {
                const known = new Set(prev.books.map((b) => b.id));
                return { status: "done", books: [...prev.books, ...books.filter((b) => !known.has(b.id))], total, page: nextPage };
            });
        } catch {
            // 條件已改變（被取消）時由新的請求接手；其他錯誤保留已載入的清單，可以再按一次
            if (!controller.signal.aborted) setSearch((prev) => ({ ...prev, status: "done" }));
        }
    }, [search.status, search.page, keyword, typeFilter]);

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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* 搜尋（min-w-0：讓 grid 欄位可以縮到比內容窄，長書名才會在手機上換行而不是撐破版面） */}
            <div className="min-w-0 rounded-2xl border border-brand-border bg-white p-4 shadow-sm">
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

                {bookTypes.length > 0 && (
                    <div role="group" aria-label={voteStr.typeFilterLabel} className="-mx-1 mt-3 flex gap-2 overflow-x-auto px-1 pb-2">
                        {/* Mantine 的全域樣式（button { font: inherit }）會蓋掉字級 class，要加 ! 才會生效。再點一次已選的分類即取消 */}
                        {bookTypes.map((type) => (
                            <ToggleChip
                                key={type.id}
                                className="text-xs!"
                                active={bookType === type.id}
                                disabled={submitting}
                                onClick={() => setBookType(bookType === type.id ? null : type.id)}
                            >
                                {type.name}
                            </ToggleChip>
                        ))}
                    </div>
                )}

                <div className="mt-3" aria-live="polite">
                    {search.status === "idle" && <p className="py-6 text-center text-xs text-brand-soft">{bookTypes.length > 0 ? voteStr.searchOrPickHint : voteStr.searchHint}</p>}
                    {search.status === "error" && <p className="py-6 text-center text-xs text-rose-600">{voteStr.searchFailed}</p>}
                    {search.status === "loading" && search.books.length === 0 && (
                        <p className="py-6 text-center text-xs text-brand-soft">{voteStr.searching}</p>
                    )}
                    {search.status === "done" && search.books.length === 0 && (
                        <p className="py-6 text-center text-xs text-brand-soft">{voteStr.searchEmpty}</p>
                    )}
                    {search.books.length > 0 && (
                        <>
                            <p className="mb-1 text-xs text-brand-soft">{voteStr.listCount(search.books.length, search.total)}</p>
                            {/* 清單可能很長，固定高度在區塊內捲動，選票那一欄才不會被推到很下面 */}
                            <div className={`max-h-[32rem] overflow-y-auto pr-1 transition-opacity ${search.status === "loading" ? "opacity-50" : ""}`}>
                                <ul className="divide-y divide-brand-line">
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
                                {search.books.length < search.total && (
                                    <div className="flex justify-center py-3">
                                        <Button loading={search.status === "more"} disabled={search.status !== "done" || submitting} onClick={loadMore}>
                                            {voteStr.loadMore}
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* 選票 */}
            <div className="flex min-w-0 flex-col rounded-2xl border border-brand-border bg-white p-4 shadow-sm">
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
                                    // Mantine 的全域樣式（textarea { font: inherit }）會蓋掉一般的字級 class，這裡要加 ! 才會生效
                                    className={inputClass({ className: "mt-2 resize-y text-sm!" })}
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
