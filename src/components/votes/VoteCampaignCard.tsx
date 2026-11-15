import Link from "next/link";
import { IconCalendarEvent, IconUsers } from "@tabler/icons-react";
import Chip from "@/components/ui/Chip";
import { votes as voteStr } from "@/lib/strings";
import { formatDateTime } from "@/lib/utils";
import { voteHref } from "@/lib/voteConfig";
import type { VoteCampaign, VoteStatus } from "@/types/vote";

const STATUS_TONE: Record<VoteStatus, "pink" | "neutral" | "success"> = {
    open: "success",
    upcoming: "pink",
    ended: "neutral",
};

/** 活動狀態標籤（進行中 / 即將開始 / 已結束） */
export function VoteStatusChip({ status }: { status: VoteStatus }) {
    return <Chip tone={STATUS_TONE[status]}>{voteStr.status[status]}</Chip>;
}

/** 活動期間文字，時間固定以台灣時間顯示 */
export function votePeriodText(campaign: Pick<VoteCampaign, "startTime" | "endTime">): string {
    const start = formatDateTime(campaign.startTime);
    const end = formatDateTime(campaign.endTime);
    if (start && end) return voteStr.period(start, end);
    if (start) return voteStr.periodFrom(start);
    if (end) return voteStr.periodUntil(end);
    return voteStr.periodUnset;
}

type VoteCampaignCardProps = {
    campaign: VoteCampaign;
    voterCount: number;
};

/** 探索頁的投票活動卡片 */
export default function VoteCampaignCard({ campaign, voterCount }: VoteCampaignCardProps) {
    return (
        <Link
            href={voteHref(campaign.id)}
            className="group flex flex-col gap-3 rounded-2xl border border-brand-border bg-white p-4 shadow-sm transition duration-200 hover:border-pink-300 hover:shadow-md"
        >
            <div className="flex items-start justify-between gap-3">
                <h3 className="line-clamp-2 break-words text-sm font-bold text-brand-text transition group-hover:text-pink-600">
                    {campaign.title || voteStr.untitled}
                </h3>
                <VoteStatusChip status={campaign.status} />
            </div>

            {campaign.text && <p className="line-clamp-2 whitespace-pre-line break-words text-xs leading-relaxed text-brand-soft">{campaign.text}</p>}

            <div className="mt-auto flex flex-col gap-1.5 border-t border-brand-line pt-2.5 text-xs text-brand-soft">
                <span className="flex items-center gap-1.5">
                    <IconCalendarEvent size={14} className="shrink-0 text-pink-300" />
                    {votePeriodText(campaign)}
                </span>
                <span className="flex items-center gap-1.5">
                    <IconUsers size={14} className="shrink-0 text-pink-300" />
                    {voteStr.voterCount(voterCount)}
                    <span aria-hidden>·</span>
                    {voteStr.limitRule(campaign.voteLimit)}
                </span>
            </div>
        </Link>
    );
}
