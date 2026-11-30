import type { VoteResultEntry, VoteResults } from "@/types/vote";

/** 投票結果的一個顯示區塊：單獨一本書，或同一個系列（至少兩部作品得票）的整組作品 */
export type VoteResultBlock = {
    key: string;
    /** 同票數同名次 */
    rank: number;
    /** 單本書為得票數；系列為投過該系列任一部作品的人數 */
    count: number;
    /** 代表作品：單本書就是它自己，系列為其中得票最多的書（封面、書名、作者都用它） */
    entry: VoteResultEntry;
    /** 區塊上的留言：系列為所有作品留言合併 */
    notes: string[];
    /** 系列資訊；單本書為 null。works 依得票由高到低 */
    series: { id: string; name: string; works: VoteResultEntry[] } | null;
};

const byCountThenTitle = (a: VoteResultEntry, b: VoteResultEntry): number =>
    b.count - a.count || (a.book?.title ?? "").localeCompare(b.book?.title ?? "", "zh-Hant") || a.bookId.localeCompare(b.bookId);

/** 把各書的得票整理成顯示區塊：同系列合併成一個區塊，依區塊票數由高到低排名 */
export function buildVoteResultBlocks({ entries, seriesVoters }: Pick<VoteResults, "entries" | "seriesVoters">): VoteResultBlock[] {
    const bySeries = new Map<string, VoteResultEntry[]>();
    const singles: VoteResultEntry[] = [];
    for (const entry of entries) {
        if (entry.seriesId && entry.seriesName) bySeries.set(entry.seriesId, [...(bySeries.get(entry.seriesId) ?? []), entry]);
        else singles.push(entry);
    }

    const blocks: Omit<VoteResultBlock, "rank">[] = singles.map((entry) => ({ key: entry.bookId, count: entry.count, entry, notes: entry.notes, series: null }));
    for (const [seriesId, group] of bySeries) {
        const works = [...group].sort(byCountThenTitle);
        const [top] = works;
        // 系列只有一部作品得票時，當作一般的書顯示
        if (works.length < 2) {
            blocks.push({ key: top.bookId, count: top.count, entry: top, notes: top.notes, series: null });
            continue;
        }
        blocks.push({
            key: `series-${seriesId}`,
            count: seriesVoters[seriesId] ?? top.count,
            entry: top,
            notes: works.flatMap((w) => w.notes),
            series: { id: seriesId, name: top.seriesName ?? "", works },
        });
    }

    blocks.sort((a, b) => b.count - a.count || byCountThenTitle(a.entry, b.entry));
    return blocks.map((block) => ({ ...block, rank: blocks.findIndex((b) => b.count === block.count) + 1 }));
}
