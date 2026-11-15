"use client";

import { useEffect, useState } from "react";
import { Modal } from "@mantine/core";
import { IconTrash } from "@tabler/icons-react";
import EmptyState from "@/components/ui/EmptyState";
import IconButton from "@/components/ui/IconButton";
import RunningLoader from "@/components/ui/RunningLoader";
import VoteBookItem from "@/components/votes/VoteBookItem";
import { VoteNoteText } from "@/components/votes/VoteNote";
import { useCustomDialog } from "@/components/providers/CustomDialogProvider";
import { dashboard as dashStr } from "@/lib/strings";
import type { AdminVoteCampaign, AdminVoteNote } from "@/types/vote";

const noteStr = dashStr.votes.notes;

type VoteNotesModalProps = {
    /** 要管理留言的活動；null 時關閉 */
    campaign: AdminVoteCampaign | null;
    onClose: () => void;
};

/** 後台：查看一個活動的所有留言並移除不當內容（活動進行中也可以先審核） */
export default function VoteNotesModal({ campaign, onClose }: VoteNotesModalProps) {
    const dialog = useCustomDialog();
    const [notes, setNotes] = useState<AdminVoteNote[]>([]);
    const [status, setStatus] = useState<"loading" | "done" | "error">("loading");
    const [removingId, setRemovingId] = useState<string | null>(null);
    const campaignId = campaign?.id ?? null;

    useEffect(() => {
        if (!campaignId) return;
        const controller = new AbortController();
        setStatus("loading");
        setNotes([]);
        fetch(`/api/admin/votes/${campaignId}/notes`, { cache: "no-store", signal: controller.signal })
            .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
            .then((data: { notes: AdminVoteNote[] }) => {
                setNotes(data.notes);
                setStatus("done");
            })
            .catch(() => {
                if (!controller.signal.aborted) setStatus("error");
            });
        return () => controller.abort();
    }, [campaignId]);

    const remove = async (target: AdminVoteNote) => {
        if (!(await dialog.confirm(noteStr.confirmRemove(target.note), noteStr.confirmRemoveTitle))) return;
        setRemovingId(target.itemId);
        try {
            const res = await fetch(`/api/admin/votes/notes/${target.itemId}`, { method: "DELETE" });
            // 404：已經被移除（例如在另一個分頁），一樣從清單拿掉
            if (!res.ok && res.status !== 404) {
                await dialog.alert(noteStr.removeFailed);
                return;
            }
            setNotes((prev) => prev.filter((n) => n.itemId !== target.itemId));
        } catch {
            await dialog.alert(noteStr.removeFailed);
        } finally {
            setRemovingId(null);
        }
    };

    return (
        <Modal
            opened={campaign !== null}
            onClose={() => removingId === null && onClose()}
            title={campaign ? noteStr.title(campaign.title || "") : ""}
            size="xl"
            centered
            classNames={{ title: "font-bold! text-brand-text!" }}
        >
            <p className="mb-3 text-xs text-brand-soft">{noteStr.hint}</p>
            {status === "loading" ? (
                <RunningLoader size="sm" className="py-10" />
            ) : status === "error" ? (
                <EmptyState message={noteStr.loadFailed} />
            ) : notes.length === 0 ? (
                <EmptyState message={noteStr.empty} />
            ) : (
                <>
                    <p className="mb-1 text-xs font-semibold text-brand-muted">{noteStr.count(notes.length)}</p>
                    <ul className="divide-y divide-brand-line">
                        {notes.map((item) => (
                            <li key={item.itemId} className="py-3">
                                <VoteBookItem
                                    book={item.book}
                                    trailing={
                                        <IconButton
                                            label={noteStr.remove}
                                            tone="danger"
                                            loading={removingId === item.itemId}
                                            disabled={removingId !== null}
                                            onClick={() => remove(item)}
                                        >
                                            <IconTrash size={16} />
                                        </IconButton>
                                    }
                                >
                                    <VoteNoteText>{item.note}</VoteNoteText>
                                </VoteBookItem>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </Modal>
    );
}
