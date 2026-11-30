import { describe, expect, it } from "vitest";
import { buildVoteResultBlocks } from "./voteResultBlocks";
import type { VoteResultEntry } from "@/types/vote";

const entry = (bookId: string, title: string, count: number, seriesId: string | null = null, notes: string[] = []): VoteResultEntry => ({
    bookId,
    book: { id: bookId, title, author: null, isbn: null, image_url: null },
    count,
    seriesId,
    seriesName: seriesId ? `系列${seriesId}` : null,
    notes,
});

describe("buildVoteResultBlocks", () => {
    it("同系列合併成一個區塊，代表作品為得票最多的書，票數為系列人數，留言合併", () => {
        const blocks = buildVoteResultBlocks({
            entries: [entry("a", "A", 3, "s", ["a1"]), entry("b", "B", 1, "s", ["b1"]), entry("c", "C", 2)],
            seriesVoters: { s: 3 },
        });

        expect(blocks).toHaveLength(2);
        expect(blocks[0]).toMatchObject({ key: "series-s", rank: 1, count: 3, notes: ["a1", "b1"] });
        expect(blocks[0].entry.bookId).toBe("a");
        expect(blocks[0].series?.works.map((w) => w.bookId)).toEqual(["a", "b"]);
        expect(blocks[1]).toMatchObject({ key: "c", rank: 2, count: 2, series: null });
    });

    it("系列只有一部作品得票時當作一般的書", () => {
        const [block] = buildVoteResultBlocks({ entries: [entry("a", "A", 2, "s")], seriesVoters: { s: 2 } });
        expect(block.series).toBeNull();
        expect(block.key).toBe("a");
    });

    it("同票數同名次，並依書名排序", () => {
        const blocks = buildVoteResultBlocks({ entries: [entry("b", "乙", 1), entry("a", "甲", 1), entry("c", "丙", 2)], seriesVoters: {} });
        expect(blocks.map((b) => [b.entry.bookId, b.rank])).toEqual([
            ["c", 1],
            ["b", 2],
            ["a", 2],
        ]);
    });
});
