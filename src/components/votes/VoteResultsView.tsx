"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Modal } from "@mantine/core";
import { IconChevronRight } from "@tabler/icons-react";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import SectionHeading from "@/components/ui/SectionHeading";
import ViewToggle from "@/components/ui/ViewToggle";
import { loadSessionState, saveSessionState } from "@/lib/sessionState";
import { votes as voteStr } from "@/lib/strings";
import type { VoteResultEntry, VoteResults } from "@/types/vote";
import VoteBookItem, { voteBookHref } from "./VoteBookItem";
import { VoteNoteBubble, VoteNoteText } from "./VoteNote";

type ViewMode = "list" | "grid";
type RankedEntry = VoteResultEntry & { rank: number };
/** 結果清單的一列：系列標題或一本書 */
type ResultRow = { kind: "series"; key: string; name: string; total: number } | { kind: "entry"; entry: RankedEntry };

const VIEW_STORAGE_KEY = "vote_results_view";
/** 格狀卡片上留言區的行數預算：短留言多顯示幾則、長留言少顯示幾則，讓各卡片高度接近、不留大片空白 */
const GRID_NOTE_LINE_BUDGET = 9;
/** 卡片上最多直接顯示幾則留言，其餘點「查看全部」在視窗中展開 */
const GRID_MAX_PREVIEW_NOTES = 5;
/** 卡片上每則留言最多顯示的行數（與 VoteNoteBubble 的 line-clamp 一致） */
const NOTE_CLAMP_LINES = 3;
/** 估算用：泡泡內一行大約能放的字數 */
const NOTE_CHARS_PER_LINE = 20;

/** 估算一則留言在卡片上會佔幾行（未截斷前） */
function estimateNoteLines(note: string): number {
    return note.split("\n").reduce((lines, paragraph) => lines + Math.max(1, Math.ceil(paragraph.length / NOTE_CHARS_PER_LINE)), 0);
}

/** 依行數預算挑出卡片上要顯示的留言（至少一則），並回報是否還有沒顯示完的內容 */
function pickPreviewNotes(notes: string[]): {
    preview: string[];
    hasMore: boolean;
} {
    const preview: string[] = [];
    let used = 0;
    let clamped = false;
    for (const note of notes) {
        const lines = estimateNoteLines(note);
        // 每則留言另外算一行：泡泡的上下內距與留言之間的間距
        const cost = Math.min(lines, NOTE_CLAMP_LINES) + 1;
        if (preview.length > 0 && (used + cost > GRID_NOTE_LINE_BUDGET || preview.length >= GRID_MAX_PREVIEW_NOTES)) break;
        preview.push(note);
        used += cost;
        if (lines > NOTE_CLAMP_LINES) clamped = true;
    }
    return { preview, hasMore: clamped || preview.length < notes.length };
}

/** 同系列的書排在一起（系列位置由其中最高票的書決定）；同系列有兩本以上時才加系列標題 */
function groupBySeries(entries: RankedEntry[], seriesVoters: Record<string, number>): ResultRow[] {
    const groups: RankedEntry[][] = [];
    const bySeries = new Map<string, RankedEntry[]>();
    for (const entry of entries) {
        if (!entry.seriesId || !entry.seriesName) {
            groups.push([entry]);
            continue;
        }
        let group = bySeries.get(entry.seriesId);
        if (!group) {
            group = [];
            bySeries.set(entry.seriesId, group);
            groups.push(group);
        }
        group.push(entry);
    }
    return groups.flatMap((group): ResultRow[] => {
        const entryRows = group.map((entry): ResultRow => ({
            kind: "entry",
            entry,
        }));
        if (group.length < 2) return entryRows;
        const { seriesId, seriesName } = group[0];
        const total = seriesVoters[seriesId ?? ""] ?? 0;
        return [
            {
                kind: "series",
                key: seriesId ?? "",
                name: seriesName ?? "",
                total,
            },
            ...entryRows,
        ];
    });
}

function SeriesHeading({ name, total }: { name: string; total: number }) {
    return (
        <div className="flex items-center justify-between gap-2 border-l-4 border-pink-300 pl-2 text-sm font-bold text-brand-text">
            <span className="min-w-0 break-words">{voteStr.seriesLabel(name)}</span>
            <span className="shrink-0 text-xs font-medium text-brand-soft">{voteStr.seriesTotal(total)}</span>
        </div>
    );
}

function RankLabel({ rank, className = "" }: { rank: number; className?: string }) {
    return (
        <span
            aria-label={voteStr.rank(rank)}
            className={`shrink-0 text-center text-sm font-bold ${rank <= 3 ? "text-pink-600" : "text-brand-soft"} ${className}`}
        >
            #{rank}
        </span>
    );
}

function VoteBar({ count, topCount }: { count: number; topCount: number }) {
    return (
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-brand-line">
            <div
                className="h-full rounded-full bg-pink-400"
                style={{
                    width: `${topCount > 0 ? Math.max(4, (count / topCount) * 100) : 0}%`,
                }}
            />
        </div>
    );
}

/** 投票結果（截止後）：列表 / 格狀檢視，留言匿名顯示 */
export default function VoteResultsView({ results }: { results: VoteResults }) {
    // 預設格狀檢視（留言較多時比列表好讀）；同一個分頁內會記住使用者切換過的檢視方式
    const [viewMode, setViewMode] = useState<ViewMode>("grid");
    /** 正在視窗中展開留言的項目 */
    const [expanded, setExpanded] = useState<RankedEntry | null>(null);

    // sessionStorage 只能在瀏覽器讀取，掛載後再還原上次的檢視方式
    useEffect(() => {
        const saved = loadSessionState<{ view: ViewMode }>(VIEW_STORAGE_KEY)?.view;
        if (saved === "grid" || saved === "list") setViewMode(saved);
    }, []);

    const changeView = (mode: ViewMode) => {
        setViewMode(mode);
        saveSessionState(VIEW_STORAGE_KEY, { view: mode });
    };

    const topCount = results.entries[0]?.count ?? 0;
    // 同票數同名次
    const entries: RankedEntry[] = results.entries.map((entry) => ({
        ...entry,
        rank: results.entries.findIndex((e) => e.count === entry.count) + 1,
    }));

    const rows = groupBySeries(entries, results.seriesVoters);

    return (
        <section>
            <SectionHeading
                rightSlot={
                    <span className="flex items-center gap-3">
                        {voteStr.voterCount(results.totalVoters)}
                        {entries.length > 0 && (
                            <ViewToggle viewMode={viewMode} onChange={changeView} listTitle={voteStr.viewList} gridTitle={voteStr.viewGrid} />
                        )}
                    </span>
                }
            >
                {voteStr.resultsTitle}
            </SectionHeading>

            {entries.length === 0 ? (
                <EmptyState message={voteStr.resultsEmpty} />
            ) : viewMode === "list" ? (
                <ol className="divide-y divide-brand-line rounded-2xl border border-brand-border bg-white px-4 shadow-sm">
                    {rows.map((row) =>
                        row.kind === "series" ? (
                            <li key={`series-${row.key}`} className="pb-1 pt-3">
                                <SeriesHeading name={row.name} total={row.total} />
                            </li>
                        ) : (
                            <li key={row.entry.bookId} className="py-3">
                                <VoteBookItem
                                    book={row.entry.book}
                                    leading={<RankLabel rank={row.entry.rank} className="w-7" />}
                                    trailing={<Chip tone={row.entry.rank === 1 ? "pink" : "neutral"}>{voteStr.voteCount(row.entry.count)}</Chip>}
                                >
                                    <VoteBar count={row.entry.count} topCount={topCount} />
                                    {/* 預設收合避免頁面過長 */}
                                    {row.entry.notes.length > 0 && (
                                        <details className="mt-2">
                                            <summary className="w-fit cursor-pointer text-xs font-semibold text-pink-600 hover:text-pink-700">
                                                {voteStr.notesCount(row.entry.notes.length)}
                                            </summary>
                                            <ul className="mt-1 space-y-1.5">
                                                {row.entry.notes.map((note, noteIndex) => (
                                                    <li key={noteIndex}>
                                                        <VoteNoteText>{note}</VoteNoteText>
                                                    </li>
                                                ))}
                                            </ul>
                                        </details>
                                    )}
                                </VoteBookItem>
                            </li>
                        ),
                    )}
                </ol>
            ) : (
                <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {rows.map((row) => {
                        if (row.kind === "series") {
                            return (
                                <li key={`series-${row.key}`} className="col-span-full">
                                    <SeriesHeading name={row.name} total={row.total} />
                                </li>
                            );
                        }
                        const { entry } = row;
                        const title = entry.book?.title || voteStr.unknownBook;
                        const { preview, hasMore } = pickPreviewNotes(entry.notes);
                        return (
                            <li key={entry.bookId} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-sm">
                                <div className="flex gap-3">
                                    <div className="relative h-28 w-20 shrink-0 overflow-hidden rounded-lg border border-brand-border bg-pink-50">
                                        {entry.book?.image_url ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={entry.book.image_url} alt={title} className="h-full w-full object-cover" loading="lazy" />
                                        ) : (
                                            <BookCoverPlaceholder size="sm" bordered={false} />
                                        )}
                                    </div>
                                    <div className="flex min-w-0 flex-1 flex-col">
                                        <div className="flex items-center justify-between gap-2">
                                            <RankLabel rank={entry.rank} className="text-lg" />
                                            <Chip tone={entry.rank === 1 ? "pink" : "neutral"}>{voteStr.voteCount(entry.count)}</Chip>
                                        </div>
                                        {entry.book ? (
                                            <Link
                                                href={voteBookHref(entry.book)}
                                                className="mt-1 line-clamp-2 break-words text-sm font-semibold text-brand-text transition hover:text-pink-600"
                                            >
                                                {title}
                                            </Link>
                                        ) : (
                                            <p className="mt-1 line-clamp-2 break-words text-sm font-semibold text-brand-text">{title}</p>
                                        )}
                                        {entry.book && <p className="mt-0.5 truncate text-xs text-brand-soft">{entry.book.author || voteStr.unknownAuthor}</p>}
                                        <div className="mt-auto">
                                            <VoteBar count={entry.count} topCount={topCount} />
                                        </div>
                                    </div>
                                </div>

                                {preview.length > 0 && (
                                    <div className="flex flex-1 flex-col gap-2 border-t border-brand-line pt-3">
                                        {preview.map((note, noteIndex) => (
                                            <VoteNoteBubble key={noteIndex} index={noteIndex} clamp>
                                                {note}
                                            </VoteNoteBubble>
                                        ))}
                                        {hasMore && (
                                            // 固定在卡片右下角（同一列卡片等高時不會懸在中間），字級比留言小一階
                                            <Button
                                                variant="ghost"
                                                className="mt-auto self-end gap-1! rounded-full! px-2.5! py-1! text-[11px]! font-medium! text-pink-600! hover:text-pink-700!"
                                                onClick={() => setExpanded(entry)}
                                            >
                                                {voteStr.moreNotes(entry.notes.length)}
                                                <IconChevronRight size={12} />
                                            </Button>
                                        )}
                                    </div>
                                )}
                            </li>
                        );
                    })}
                </ol>
            )}

            {/* 展開全部留言 */}
            <Modal
                opened={expanded !== null}
                onClose={() => setExpanded(null)}
                title={expanded ? voteStr.notesModalTitle(expanded.notes.length) : ""}
                size="lg"
                centered
                // 標題與「投票結果」區塊標題同色、同字重
                classNames={{ title: "font-bold! text-brand-text!" }}
            >
                {expanded && (
                    <div className="flex flex-col gap-4">
                        <div className="rounded-2xl border border-brand-border bg-white p-3">
                            <VoteBookItem
                                book={expanded.book}
                                leading={<RankLabel rank={expanded.rank} className="w-7" />}
                                trailing={<Chip tone="neutral">{voteStr.voteCount(expanded.count)}</Chip>}
                            />
                        </div>
                        <ul className="flex flex-col gap-3">
                            {expanded.notes.map((note, noteIndex) => (
                                <li key={noteIndex}>
                                    <VoteNoteBubble index={noteIndex}>{note}</VoteNoteBubble>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}
            </Modal>
        </section>
    );
}
