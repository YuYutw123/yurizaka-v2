import { beforeEach, describe, expect, it, vi } from "vitest";
import { callsOf, createSupabaseMock } from "../../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { areBooksVotable, castBallot, getUserBallot, getVoteCampaign, getVoteResults, listVoteCampaigns } from "./voteRepository";

const CAMPAIGN = "11111111-1111-4111-8111-111111111111";
const USER = "22222222-2222-4222-8222-222222222222";
const BOOK_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BOOK_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const BOOK_C = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const NOW = new Date("2026-06-15T00:00:00Z");

const setting = (id: string, description: string | null, start: string | null, end: string | null) => ({
    id,
    title: `活動 ${id}`,
    description,
    start_time: start,
    end_time: end,
});
const pick = (bookId: string, note: string | null = null) => ({ bookId, note });
const book = (id: string, title: string) => ({ id, title, author: "作者", isbn: null, image_url: null });

function use(options: Parameters<typeof createSupabaseMock>[0]) {
    const mock = createSupabaseMock(options);
    mockState.client = mock.client;
    return mock;
}

describe("voteRepository", () => {
    beforeEach(() => {
        mockState.client = null;
    });

    describe("listVoteCampaigns", () => {
        it("解析設定、排除非投票活動，並依 進行中 → 即將開始 → 已結束 排序", async () => {
            use({
                tables: {
                    vote_settings: [
                        {
                            data: [
                                setting("upcoming", "type=vote, voteLimit=3", "2026-07-01T00:00:00Z", "2026-07-31T00:00:00Z"),
                                setting("open", "type=vote, voteLimit=2\n說明", "2026-06-01T00:00:00Z", "2026-06-30T00:00:00Z"),
                                setting("survey", "type=survey", "2026-06-01T00:00:00Z", null),
                                setting("ended", null, "2026-05-01T00:00:00Z", "2026-05-31T00:00:00Z"),
                            ],
                        },
                    ],
                },
            });

            const campaigns = await listVoteCampaigns(NOW);

            expect(campaigns.map((c) => [c.id, c.status, c.voteLimit])).toEqual([
                ["open", "open", 2],
                ["upcoming", "upcoming", 3],
                ["ended", "ended", 1],
            ]);
            expect(campaigns[0].text).toBe("說明");
        });
    });

    describe("getVoteCampaign", () => {
        it("id 不是 uuid 時不查詢資料庫", async () => {
            const mock = use({});
            expect(await getVoteCampaign("../../etc", NOW)).toBeNull();
            expect(mock.queries).toHaveLength(0);
        });

        it("type 不是 vote 的活動視為不存在", async () => {
            use({ tables: { vote_settings: [{ data: setting(CAMPAIGN, "type=survey", null, null) }] } });
            expect(await getVoteCampaign(CAMPAIGN, NOW)).toBeNull();
        });
    });

    describe("areBooksVotable", () => {
        it("全部存在且未下架才通過", async () => {
            const mock = use({ tables: { books: [{ data: [{ id: BOOK_A }, { id: BOOK_B }] }, { data: [{ id: BOOK_A }] }] } });
            expect(await areBooksVotable([BOOK_A, BOOK_B])).toBe(true);
            expect(await areBooksVotable([BOOK_A, BOOK_B])).toBe(false);
            expect(callsOf(mock.queries, "books", "is")).toEqual([["deleted_at", null]]);
        });

        it("空清單或非 uuid 直接拒絕，不查詢資料庫", async () => {
            const mock = use({});
            expect(await areBooksVotable([])).toBe(false);
            expect(await areBooksVotable(["1 or 1=1"])).toBe(false);
            expect(mock.queries).toHaveLength(0);
        });
    });

    describe("getUserBallot", () => {
        it("沒投過回傳 null", async () => {
            use({ tables: { votes: [{ data: [] }] } });
            expect(await getUserBallot(CAMPAIGN, USER)).toBeNull();
        });

        it("回傳選票上的書，順序與選票一致", async () => {
            use({
                tables: {
                    votes: [{ data: [{ id: "v1", created_at: "2026-06-10T00:00:00Z", vote_items: [{ item: BOOK_B, note: " 推薦理由 " }, { item: BOOK_A, note: "  " }] }] }],
                    books: [{ data: [book(BOOK_A, "A"), book(BOOK_B, "B")] }],
                },
            });
            const ballot = await getUserBallot(CAMPAIGN, USER);
            expect(ballot?.votedAt).toBe("2026-06-10T00:00:00Z");
            expect(ballot?.items.map((i) => [i.book.title, i.note])).toEqual([
                ["B", "推薦理由"],
                ["A", null],
            ]);
        });

        it("note 欄位尚未建立時改成不讀備註", async () => {
            const mock = use({
                tables: {
                    votes: [
                        { data: null, error: { message: "column vote_items_1.note does not exist", code: "42703" } },
                        { data: [{ id: "v1", created_at: "2026-06-10T00:00:00Z", vote_items: [{ item: BOOK_A }] }] },
                    ],
                    books: [{ data: [book(BOOK_A, "A")] }],
                },
            });
            const ballot = await getUserBallot(CAMPAIGN, USER);
            expect(ballot?.items).toEqual([{ book: book(BOOK_A, "A"), note: null }]);
            expect(callsOf(mock.queries, "votes", "select", 1)).toEqual([["id, created_at, vote_items(item)"]]);
        });
    });

    describe("castBallot", () => {
        it("已投過時不寫入任何資料", async () => {
            const mock = use({ tables: { votes: [{ data: [{ id: "old" }] }] } });
            expect(await castBallot(CAMPAIGN, USER, [pick(BOOK_A)])).toBe("already_voted");
            expect(mock.queries).toHaveLength(1);
        });

        it("寫入一張選票與每本書一筆項目（item 存書籍 ID）", async () => {
            const mock = use({
                tables: {
                    votes: [{ data: [] }, { data: { id: "new" } }, { data: [{ id: "new" }] }],
                    vote_items: [{ data: null }],
                },
            });

            expect(await castBallot(CAMPAIGN, USER, [pick(BOOK_A, "很好看"), pick(BOOK_B)])).toBe("ok");
            expect(callsOf(mock.queries, "votes", "insert", 1)).toEqual([[{ vote_setting_id: CAMPAIGN, user_id: USER }]]);
            expect(callsOf(mock.queries, "vote_items", "insert")).toEqual([
                [
                    [
                        { vote_id: "new", item: BOOK_A, note: "很好看" },
                        { vote_id: "new", item: BOOK_B, note: null },
                    ],
                ],
            ]);
        });

        it("整張選票都沒有備註時不送 note 欄位", async () => {
            const mock = use({
                tables: {
                    votes: [{ data: [] }, { data: { id: "new" } }, { data: [{ id: "new" }] }],
                    vote_items: [{ data: null }],
                },
            });

            expect(await castBallot(CAMPAIGN, USER, [pick(BOOK_A)])).toBe("ok");
            expect(callsOf(mock.queries, "vote_items", "insert")).toEqual([[[{ vote_id: "new", item: BOOK_A }]]]);
        });

        it("同時送出兩次：不是最早的那張會被撤回，也不寫入項目", async () => {
            const mock = use({ tables: { votes: [{ data: [] }, { data: { id: "new" } }, { data: [{ id: "other" }] }, { data: null }] } });

            expect(await castBallot(CAMPAIGN, USER, [pick(BOOK_A)])).toBe("already_voted");
            expect(callsOf(mock.queries, "votes", "delete", 3)).toHaveLength(1);
            expect(callsOf(mock.queries, "votes", "eq", 3)).toEqual([["id", "new"]]);
            expect(mock.queries.some((q) => q.table === "vote_items")).toBe(false);
        });

        it("項目寫入失敗時撤回選票並丟出錯誤", async () => {
            const mock = use({
                tables: {
                    votes: [{ data: [] }, { data: { id: "new" } }, { data: [{ id: "new" }] }, { data: null }],
                    vote_items: [{ data: null, error: { message: "insert failed" } }],
                },
            });

            await expect(castBallot(CAMPAIGN, USER, [pick(BOOK_A)])).rejects.toThrow("insert failed");
            expect(callsOf(mock.queries, "votes", "delete", 3)).toHaveLength(1);
        });
    });

    describe("getVoteResults", () => {
        it("統計各書得票數並由高到低排序，同一張選票重複的書只算一次，並收集非空白的備註", async () => {
            use({
                tables: {
                    votes: [
                        {
                            data: [
                                { id: "v1", created_at: "", vote_items: [{ item: BOOK_A, note: null }, { item: BOOK_B, note: "第一則" }] },
                                { id: "v2", created_at: "", vote_items: [{ item: BOOK_B, note: "" }, { item: BOOK_B, note: "重複的不算" }] },
                                { id: "v3", created_at: "", vote_items: [{ item: BOOK_B, note: "第二則" }, { item: BOOK_C }] },
                                { id: "v4", created_at: "", vote_items: [] },
                            ],
                        },
                    ],
                    // BOOK_C 已不存在
                    books: [{ data: [book(BOOK_A, "A"), book(BOOK_B, "B")] }],
                },
            });

            const results = await getVoteResults(CAMPAIGN);

            expect(results.totalVoters).toBe(4);
            expect(results.entries.map((e) => [e.book?.title ?? null, e.count, e.notes])).toEqual([
                ["B", 3, ["第一則", "第二則"]],
                [null, 1, []],
                ["A", 1, []],
            ]);
        });

        it("沒有人投票時不查詢書籍", async () => {
            const mock = use({ tables: { votes: [{ data: [] }] } });
            expect(await getVoteResults(CAMPAIGN)).toEqual({ totalVoters: 0, entries: [] });
            expect(mock.queries.some((q) => q.table === "books")).toBe(false);
        });
    });
});
