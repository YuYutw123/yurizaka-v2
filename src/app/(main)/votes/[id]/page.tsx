import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { IconArrowLeft, IconCalendarEvent, IconUsers } from "@tabler/icons-react";
import Button from "@/components/ui/Button";
import Chip from "@/components/ui/Chip";
import EmptyState from "@/components/ui/EmptyState";
import PageHero from "@/components/ui/PageHero";
import SectionHeading from "@/components/ui/SectionHeading";
import VoteBallot from "@/components/votes/VoteBallot";
import VoteBookItem from "@/components/votes/VoteBookItem";
import { VoteStatusChip, votePeriodText } from "@/components/votes/VoteCampaignCard";
import { countVoters, getUserBallot, getVoteCampaign, getVoteResults } from "@/lib/repositories/voteRepository";
import { buildMetadata, plainTextExcerpt } from "@/lib/seo";
import { votes as voteStr } from "@/lib/strings";
import { formatDateTime } from "@/lib/utils";
import { requireAuth } from "@/server/requireAuth";
import "@/styles/globals.css";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { id } = await params;
    const campaign = await getVoteCampaign(id);
    if (!campaign) return buildMetadata({ title: voteStr.sectionTitle, path: `/votes/${id}`, noIndex: true });
    return buildMetadata({
        title: campaign.title || voteStr.untitled,
        description: plainTextExcerpt(campaign.text) || voteStr.metaDesc,
        path: `/votes/${campaign.id}`,
    });
}

/** 目前登入的使用者；未登入回傳 null */
async function getViewer(): Promise<{ id: string; is_suspended: boolean } | null> {
    try {
        const user = await requireAuth();
        return user?.id ? { id: user.id, is_suspended: user.is_suspended } : null;
    } catch {
        return null;
    }
}

function Notice({ children }: { children: React.ReactNode }) {
    return <div className="rounded-2xl border border-brand-border bg-white p-6 text-center text-sm text-brand-muted shadow-sm">{children}</div>;
}

/** 投票備註：使用者輸入的純文字，保留換行 */
function NoteText({ children }: { children: string }) {
    return <p className="mt-1.5 whitespace-pre-line break-words border-l-2 border-pink-200 pl-2 text-xs leading-relaxed text-brand-muted">{children}</p>;
}

export default async function VotePage({ params }: PageProps) {
    const { id } = await params;
    const campaign = await getVoteCampaign(id);
    if (!campaign) notFound();

    const viewer = await getViewer();
    // 結果只在截止後公開，進行中不查詢也不送到前端
    const [voterCount, ballot, results] = await Promise.all([
        countVoters(campaign.id),
        viewer ? getUserBallot(campaign.id, viewer.id) : null,
        campaign.status === "ended" ? getVoteResults(campaign.id) : null,
    ]);
    const topCount = results?.entries[0]?.count ?? 0;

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
                {/* 活動說明與規則 */}
                <section>
                    <SectionHeading>{voteStr.rulesTitle}</SectionHeading>
                    <div className="rounded-2xl border border-brand-border bg-white p-5 shadow-sm">
                        {campaign.text && <p className="mb-4 whitespace-pre-line break-words text-sm leading-relaxed text-brand-text">{campaign.text}</p>}
                        <ul className="list-disc space-y-1 pl-5 text-sm text-brand-muted">
                            <li>{voteStr.limitRule(campaign.voteLimit)}</li>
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
                                    <VoteBookItem book={book}>{note && <NoteText>{note}</NoteText>}</VoteBookItem>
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
                            <VoteBallot campaignId={campaign.id} voteLimit={campaign.voteLimit} />
                        )}
                    </section>
                )}

                {/* 投票結果（截止後） */}
                {results && (
                    <section>
                        <SectionHeading rightSlot={voteStr.voterCount(results.totalVoters)}>{voteStr.resultsTitle}</SectionHeading>
                        {results.entries.length === 0 ? (
                            <EmptyState message={voteStr.resultsEmpty} />
                        ) : (
                            <ol className="divide-y divide-brand-line rounded-2xl border border-brand-border bg-white px-4 shadow-sm">
                                {results.entries.map((entry, index) => {
                                    // 同票數同名次
                                    const rank = results.entries.findIndex((e) => e.count === entry.count) + 1;
                                    return (
                                        <li key={entry.bookId} className="py-3">
                                            <VoteBookItem
                                                book={entry.book}
                                                leading={
                                                    <span
                                                        aria-label={voteStr.rank(rank)}
                                                        className={`w-7 shrink-0 text-center text-sm font-bold ${rank <= 3 ? "text-pink-600" : "text-brand-soft"}`}
                                                    >
                                                        {rank}
                                                    </span>
                                                }
                                                trailing={<Chip tone={index === 0 ? "pink" : "neutral"}>{voteStr.voteCount(entry.count)}</Chip>}
                                            >
                                                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-brand-line">
                                                    <div
                                                        className="h-full rounded-full bg-pink-400"
                                                        style={{ width: `${topCount > 0 ? Math.max(4, (entry.count / topCount) * 100) : 0}%` }}
                                                    />
                                                </div>
                                                {/* 備註匿名公開，預設收合避免頁面過長 */}
                                                {entry.notes.length > 0 && (
                                                    <details className="mt-2">
                                                        <summary className="w-fit cursor-pointer text-xs font-semibold text-pink-600 hover:text-pink-700">
                                                            {voteStr.notesCount(entry.notes.length)}
                                                        </summary>
                                                        <ul className="mt-1 space-y-1.5">
                                                            {entry.notes.map((note, noteIndex) => (
                                                                <li key={noteIndex}>
                                                                    <NoteText>{note}</NoteText>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </details>
                                                )}
                                            </VoteBookItem>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </section>
                )}
            </div>
        </div>
    );
}
