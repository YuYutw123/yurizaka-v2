"use client";

import { Modal } from "@mantine/core";
import Chip from "@/components/ui/Chip";
import { votes as voteStr } from "@/lib/strings";
import type { VoteResultBlock } from "@/lib/voteResultBlocks";
import VoteBookItem from "./VoteBookItem";
import { VoteNoteText } from "./VoteNote";

type VoteSeriesWorksModalProps = {
    /** 要檢視的系列區塊；null 代表視窗關閉 */
    block: VoteResultBlock | null;
    onClose: () => void;
};

/** 系列中所有得票作品：各自的票數與留言 */
export default function VoteSeriesWorksModal({ block, onClose }: VoteSeriesWorksModalProps) {
    const series = block?.series;
    return (
        <Modal
            opened={!!series}
            onClose={onClose}
            title={series ? voteStr.seriesWorksTitle(series.name) : ""}
            size="lg"
            centered
            classNames={{ title: "font-bold! text-brand-text!" }}
        >
            {block && series && (
                <div className="flex flex-col gap-3">
                    <p role="note" className="rounded-xl border border-pink-100 bg-pink-50 px-3 py-2 text-xs leading-relaxed text-brand-muted">
                        {voteStr.seriesWorksNote}
                    </p>
                    <p className="flex flex-wrap items-center gap-x-3 text-xs text-brand-soft">
                        <span>{voteStr.seriesWorksHint(series.works.length)}</span>
                        <span>{voteStr.seriesTotal(block.count)}</span>
                    </p>
                    <ul className="divide-y divide-brand-line rounded-2xl border border-brand-border bg-white px-4">
                        {series.works.map((work) => (
                            <li key={work.bookId} className="py-3">
                                <VoteBookItem book={work.book} trailing={<Chip tone="neutral">{voteStr.voteCount(work.count)}</Chip>}>
                                    {work.notes.length > 0 && (
                                        <details className="mt-2">
                                            <summary className="w-fit cursor-pointer text-xs font-semibold text-pink-600 hover:text-pink-700">
                                                {voteStr.notesCount(work.notes.length)}
                                            </summary>
                                            <ul className="mt-1 space-y-1.5">
                                                {work.notes.map((note, index) => (
                                                    <li key={index}>
                                                        <VoteNoteText>{note}</VoteNoteText>
                                                    </li>
                                                ))}
                                            </ul>
                                        </details>
                                    )}
                                </VoteBookItem>
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </Modal>
    );
}
