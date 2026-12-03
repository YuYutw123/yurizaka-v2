import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { IconArrowLeft, IconCalendarEvent, IconUsers } from "@tabler/icons-react";
import Button from "@/components/ui/Button";
import PageHero from "@/components/ui/PageHero";
import SectionHeading from "@/components/ui/SectionHeading";
import VoteBallot from "@/components/votes/VoteBallot";
import VoteBookItem from "@/components/votes/VoteBookItem";
import { VoteStatusChip, votePeriodText } from "@/components/votes/VoteCampaignCard";
import { VoteNoteText } from "@/components/votes/VoteNote";
import VoteResultsView from "@/components/votes/VoteResultsView";
import { countVoters, getUserBallot, getVoteCampaign, getVoteResults, listBookTypes } from "@/lib/repositories/voteRepository";
import { buildMetadata, plainTextExcerpt } from "@/lib/seo";
import { votes as voteStr } from "@/lib/strings";
import { formatDateTime } from "@/lib/utils";
import { voteHref, voteShortId } from "@/lib/voteConfig";
import { requireAuth } from "@/server/requireAuth";
import "@/styles/globals.css";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { id } = await params;
    // 不公開的活動在這裡視為不存在，標題不會外洩
    const campaign = await getVoteCampaign(id);
    if (!campaign) return buildMetadata({ title: voteStr.sectionTitle, path: `/votes/${id}`, noIndex: true });
    return buildMetadata({
        title: campaign.title || voteStr.untitled,
        description: plainTextExcerpt(campaign.text) || voteStr.metaDesc,
        path: voteHref(campaign.id),
    });
}

/** 目前登入的使用者；未登入回傳 null */
async function getViewer(): Promise<{ id: string; is_suspended: boolean; isAdmin: boolean } | null> {
    try {
        const user = await requireAuth();
        return user?.id ? { id: user.id, is_suspended: user.is_suspended, isAdmin: user.role === "admin" && !user.is_suspended } : null;
    } catch {
        return null;
    }
}

function Notice({ children }: { children: React.ReactNode }) {
    return <div className="rounded-2xl border border-brand-border bg-white p-6 text-center text-sm text-brand-muted shadow-sm">{children}</div>;
}

export default async function VotePage({ params }: PageProps) {
    const { id } = await params;
    const viewer = await getViewer();
    // 不公開的活動只有管理員可以預覽，其他人一律 404
    const campaign = await getVoteCampaign(id, new Date(), viewer?.isAdmin ?? false);
    if (!campaign) notFound();
    // 網址統一用短代碼；舊的完整 ID 網址（或小寫）導向正式網址
    if (id !== voteShortId(campaign.id)) permanentRedirect(voteHref(campaign.id));

    // 結果只在截止後公開，進行中不查詢也不送到前端
    const restricted = campaign.bookTypeIds.length > 0;
    const canVote = campaign.status === "open" && viewer !== null && !viewer.is_suspended;
    // 進行中的即時狀況只給管理員，一般使用者不查詢也不送到前端
    const showLiveResults = campaign.status === "open" && (viewer?.isAdmin ?? false);
    const [voterCount, ballot, results, liveResults, bookTypes] = await Promise.all([
        countVoters(campaign.id),
        viewer ? getUserBallot(campaign.id, viewer.id) : null,
        campaign.status === "ended" ? getVoteResults(campaign.id) : null,
        showLiveResults ? getVoteResults(campaign.id) : null,
        // 有限制分類時用來顯示規則；可以投票時也需要分類清單給投票區（沒限制就是全部分類）
        restricted ? listBookTypes(campaign.bookTypeIds) : canVote ? listBookTypes() : [],
    ]);

    return (
        <div className="min-h-screen bg-gradient-to-b from-[#fff6fb] to-white">
            <PageHero
                title={campaign.title || voteStr.untitled}
                maxWidth="4xl"
                description={
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
                        <VoteStatusChip status={campaign.status} />
                        <span className="flex items-center gap-1.5">
                            <IconCalendarEvent size={16} className="shrink-0 text-pink-300" />
                            {votePeriodText(campaign)}
                        </span>
                        <span className="flex items-center gap-1.5">
                            <IconUsers size={16} className="shrink-0 text-pink-300" />
                            {voteStr.voterCount(voterCount)}
                        </span>
                    </div>
                }
            >
                <Button href="/explore" icon={<IconArrowLeft size={14} />}>
                    {voteStr.backToExplore}
                </Button>
            </PageHero>

            <div className="mx-auto flex max-w-4xl flex-col gap-10 px-4 py-8 sm:px-8">
                {!campaign.isPublic && (
                    <p role="status" className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                        {voteStr.hiddenNotice}
                    </p>
                )}

                {/* 活動說明與規則 */}
                <section>
                    <SectionHeading>{voteStr.rulesTitle}</SectionHeading>
                    <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
                        {campaign.text && <p className="mb-4 whitespace-pre-line break-words text-sm leading-relaxed text-brand-text">{campaign.text}</p>}
                        <ul className="list-disc space-y-1 pl-5 text-sm text-brand-muted">
                            <li>{voteStr.limitRule(campaign.voteLimit)}</li>
                            {restricted && bookTypes.length > 0 && <li>{voteStr.bookTypesRule(bookTypes.map((t) => t.name).join("、"))}</li>}
                            <li>{voteStr.noModifyRule}</li>
                            {campaign.status !== "ended" && <li>{voteStr.notesPublicRule}</li>}
                            {campaign.status !== "ended" && <li>{voteStr.resultsAfterEnd}</li>}
                        </ul>
                    </div>
                </section>

                {/* 已投出的選票 */}
                {ballot && (
                    <section>
                        <SectionHeading rightSlot={voteStr.votedAt(formatDateTime(ballot.votedAt))}>{voteStr.myBallotTitle}</SectionHeading>
                        <ul className="divide-y divide-brand-line rounded-2xl border border-brand-border bg-white px-4 shadow-sm">
                            {ballot.items.map(({ book, note }) => (
                                <li key={book.id} className="py-3">
                                    <VoteBookItem book={book}>{note && <VoteNoteText>{note}</VoteNoteText>}</VoteBookItem>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {/* 投票區 */}
                {!ballot && campaign.status !== "ended" && (
                    <section>
                        <SectionHeading>{voteStr.ballotTitle}</SectionHeading>
                        {campaign.status === "upcoming" ? (
                            <Notice>{campaign.startTime ? voteStr.upcomingNotice(formatDateTime(campaign.startTime)) : voteStr.status.upcoming}</Notice>
                        ) : !viewer ? (
                            <Notice>
                                <p className="mb-3">{voteStr.loginPrompt}</p>
                                <Button href="/login" variant="primary" size="sm">
                                    {voteStr.loginButton}
                                </Button>
                            </Notice>
                        ) : viewer.is_suspended ? (
                            <Notice>{voteStr.suspended}</Notice>
                        ) : (
                            <VoteBallot campaignId={campaign.id} voteLimit={campaign.voteLimit} bookTypes={bookTypes} restricted={restricted} />
                        )}
                    </section>
                )}

                {/* 目前投票狀況（進行中，僅管理員） */}
                {liveResults && (
                    <div className="flex flex-col gap-4">
                        <p role="status" className="rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
                            {voteStr.liveResultsAdminNotice}
                        </p>
                        <VoteResultsView results={liveResults} title={voteStr.liveResultsTitle} />
                    </div>
                )}

                {/* 投票結果（截止後） */}
                {results && <VoteResultsView results={results} />}
            </div>
        </div>
    );
}
