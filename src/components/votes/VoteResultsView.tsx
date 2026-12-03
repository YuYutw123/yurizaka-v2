"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Modal } from "@mantine/core";
import { IconBooks, IconChevronRight } from "@tabler/icons-react";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import SectionHeading from "@/components/ui/SectionHeading";
import ViewToggle from "@/components/ui/ViewToggle";
import { loadSessionState, saveSessionState } from "@/lib/sessionState";
import { votes as voteStr } from "@/lib/strings";
import { buildVoteResultBlocks, type VoteResultBlock } from "@/lib/voteResultBlocks";
import type { VoteResults } from "@/types/vote";
import VoteBookItem, { voteBookHref } from "./VoteBookItem";
import { VoteNoteBubble, VoteNoteText } from "./VoteNote";
import VoteSeriesWorksModal from "./VoteSeriesWorksModal";

type ViewMode = "list" | "grid";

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

/** 區塊標題：系列顯示「系列名稱＋系列」，單本書顯示書名（undefined 代表沿用書名） */
function blockTitle(block: VoteResultBlock): string | undefined {
    return block.series ? voteStr.seriesLabel(block.series.name) : undefined;
}

/** 系列區塊上的按鈕：顯示系列名稱，點擊後在視窗中檢視系列的所有得票作品 */
function SeriesWorksButton({ block, onOpen, className = "" }: { block: VoteResultBlock; onOpen: (block: VoteResultBlock) => void; className?: string }) {
    if (!block.series) return null;
    return (
        <Button
            variant="secondary"
            icon={<IconBooks size={12} />}
            title={voteStr.seriesLabel(block.series.name)}
            className={`max-w-full gap-1! rounded-full! px-2.5! py-0.5! text-[11px]! font-medium! text-pink-600! shadow-none! ${className}`}
            onClick={() => onOpen(block)}
        >
            <span className="truncate">{voteStr.seriesWorksButton(block.series.works.length)}</span>
        </Button>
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

/** 投票結果：列表 / 格狀檢視，留言匿名顯示；截止後公開，進行中只給管理員看（title 可換成「目前投票狀況」） */
export default function VoteResultsView({ results, title = voteStr.resultsTitle }: { results: VoteResults; title?: string }) {
    // 預設格狀檢視（留言較多時比列表好讀）；同一個分頁內會記住使用者切換過的檢視方式
    const [viewMode, setViewMode] = useState<ViewMode>("grid");
    /** 正在視窗中展開留言的項目 */
    const [expanded, setExpanded] = useState<VoteResultBlock | null>(null);
    /** 正在視窗中檢視作品的系列 */
    const [seriesBlock, setSeriesBlock] = useState<VoteResultBlock | null>(null);

    // sessionStorage 只能在瀏覽器讀取，掛載後再還原上次的檢視方式
    useEffect(() => {
        const saved = loadSessionState<{ view: ViewMode }>(VIEW_STORAGE_KEY)?.view;
        if (saved === "grid" || saved === "list") setViewMode(saved);
    }, []);

    const changeView = (mode: ViewMode) => {
        setViewMode(mode);
        saveSessionState(VIEW_STORAGE_KEY, { view: mode });
    };

    // 同系列合併成一個區塊，區塊的名次與票數依系列人數計算
    const blocks = buildVoteResultBlocks(results);
    const topCount = blocks[0]?.count ?? 0;

    return (
        <section>
            <SectionHeading
                rightSlot={
                    <span className="flex items-center gap-3">
                        {voteStr.voterCount(results.totalVoters)}
                        {blocks.length > 0 && (
                            <ViewToggle viewMode={viewMode} onChange={changeView} listTitle={voteStr.viewList} gridTitle={voteStr.viewGrid} />
                        )}
                    </span>
                }
            >
                {title}
            </SectionHeading>

            {blocks.length === 0 ? (
                <EmptyState message={voteStr.resultsEmpty} />
            ) : viewMode === "list" ? (
                <ol className="divide-y divide-brand-line rounded-2xl border border-brand-border bg-white px-4 shadow-sm">
                    {blocks.map((block) => (
                        <li key={block.key} className="py-3">
                            <VoteBookItem
                                book={block.entry.book}
                                title={blockTitle(block)}
                                leading={<RankLabel rank={block.rank} className="w-7" />}
                                trailing={<Chip tone={block.rank === 1 ? "pink" : "neutral"}>{voteStr.voteCount(block.count)}</Chip>}
                            >
                                <VoteBar count={block.count} topCount={topCount} />
                                {block.series && <SeriesWorksButton block={block} onOpen={setSeriesBlock} className="mt-1.5" />}
                                {/* 預設收合避免頁面過長 */}
                                {block.notes.length > 0 && (
                                    <details className="mt-2">
                                        <summary className="w-fit cursor-pointer text-xs font-semibold text-pink-600 hover:text-pink-700">
                                            {voteStr.notesCount(block.notes.length)}
                                        </summary>
                                        <ul className="mt-1 space-y-1.5">
                                            {block.notes.map((note, noteIndex) => (
                                                <li key={noteIndex}>
                                                    <VoteNoteText>{note}</VoteNoteText>
                                                </li>
                                            ))}
                                        </ul>
                                    </details>
                                )}
                            </VoteBookItem>
                        </li>
                    ))}
                </ol>
            ) : (
                <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {blocks.map((block) => {
                        const { entry } = block;
                        const title = blockTitle(block) ?? (entry.book?.title || voteStr.unknownBook);
                        const { preview, hasMore } = pickPreviewNotes(block.notes);
                        return (
                            <li key={block.key} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-sm">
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
                                            <RankLabel rank={block.rank} className="text-lg" />
                                            <Chip tone={block.rank === 1 ? "pink" : "neutral"}>{voteStr.voteCount(block.count)}</Chip>
                                        </div>
                                        {entry.book && !block.series ? (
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
                                        {block.series && <SeriesWorksButton block={block} onOpen={setSeriesBlock} className="mt-1.5 self-start" />}
                                        <div className="mt-auto">
                                            <VoteBar count={block.count} topCount={topCount} />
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
                                                onClick={() => setExpanded(block)}
                                            >
                                                {voteStr.moreNotes(block.notes.length)}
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
                                book={expanded.entry.book}
                                title={blockTitle(expanded)}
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

            <VoteSeriesWorksModal block={seriesBlock} onClose={() => setSeriesBlock(null)} />
        </section>
    );
}
