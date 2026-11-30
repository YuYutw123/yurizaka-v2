import { beforeEach, describe, expect, it, vi } from "vitest";
import { callsOf, createSupabaseMock } from "../../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import {
    areBooksVotable,
    castBallot,
    createVoteSetting,
    deleteVoteSetting,
    getUserBallot,
    getVoteCampaign,
    getVoteResults,
    listCampaignNotes,
    listVoteCampaigns,
    removeVoteNote,
    updateVoteSetting,
} from "./voteRepository";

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

    describe("不公開的活動", () => {
        const rows = [
            setting("public", "type=vote, voteLimit=3", "2026-06-01T00:00:00Z", null),
            setting("hidden", "type=vote, voteLimit=3, public=false", "2026-06-01T00:00:00Z", null),
        ];

        it("列表預設不包含，後台（includeHidden）才包含", async () => {
            use({ tables: { vote_settings: [{ data: rows }, { data: rows }] } });
            expect((await listVoteCampaigns(NOW)).map((c) => c.id)).toEqual(["public"]);
            expect((await listVoteCampaigns(NOW, true)).map((c) => [c.id, c.isPublic])).toEqual([
                ["public", true],
                ["hidden", false],
            ]);
        });

        it("取得單一活動時預設視為不存在，管理員（includeHidden）才取得到", async () => {
            const hidden = setting(CAMPAIGN, "type=vote, voteLimit=3, public=false", null, null);
            use({ tables: { vote_settings: [{ data: hidden }, { data: hidden }] } });
            expect(await getVoteCampaign(CAMPAIGN, NOW)).toBeNull();
            expect(await getVoteCampaign(CAMPAIGN, NOW, true)).toMatchObject({ id: CAMPAIGN, isPublic: false });
        });
    });

    describe("設定與說明文字分開存放", () => {
        it("config 有值時，description 整段都是說明文字，裡面的 key=value 不會被當成設定", async () => {
            const row = { ...setting(CAMPAIGN, "voteLimit=9\n報名方式：a=b", null, null), config: "type=vote, voteLimit=2, public=false" };
            use({ tables: { vote_settings: [{ data: row }] } });
            expect(await getVoteCampaign(CAMPAIGN, NOW, true)).toMatchObject({ voteLimit: 2, isPublic: false, text: "voteLimit=9\n報名方式：a=b" });
        });

        it("config 是空的舊資料仍從 description 解析設定", async () => {
            const row = { ...setting(CAMPAIGN, "type=vote, voteLimit=4\n說明", null, null), config: null };
            use({ tables: { vote_settings: [{ data: row }] } });
            expect(await getVoteCampaign(CAMPAIGN, NOW)).toMatchObject({ voteLimit: 4, text: "說明" });
        });
    });

    describe("getVoteCampaign", () => {
        it("id 不是 uuid 時不查詢資料庫", async () => {
            const mock = use({});
            expect(await getVoteCampaign("../../etc", NOW)).toBeNull();
            expect(mock.queries).toHaveLength(0);
        });

        it("可以用網址上的短代碼（ID 前 8 碼，不分大小寫）取得，以範圍比對 uuid", async () => {
            const mock = use({ tables: { vote_settings: [{ data: [setting(CAMPAIGN, "type=vote", null, null)] }] } });
            expect(await getVoteCampaign("11111111", NOW)).toMatchObject({ id: CAMPAIGN });
            expect(callsOf(mock.queries, "vote_settings", "gte")).toEqual([["id", "11111111-0000-0000-0000-000000000000"]]);
            expect(callsOf(mock.queries, "vote_settings", "lte")).toEqual([["id", "11111111-ffff-ffff-ffff-ffffffffffff"]]);

            const upper = use({ tables: { vote_settings: [{ data: [setting(CAMPAIGN, "type=vote", null, null)] }] } });
            expect(await getVoteCampaign("ABCDEF12", NOW)).not.toBeNull();
            expect(callsOf(upper.queries, "vote_settings", "gte")).toEqual([["id", "abcdef12-0000-0000-0000-000000000000"]]);
        });

        it("短代碼對到兩個活動時視為找不到", async () => {
            use({ tables: { vote_settings: [{ data: [setting("a", "type=vote", null, null), setting("b", "type=vote", null, null)] }] } });
            expect(await getVoteCampaign("11111111", NOW)).toBeNull();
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

        it("活動有限制分類時，每本書都必須屬於其中一個分類", async () => {
            const TYPE = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
            const books = { data: [{ id: BOOK_A }, { id: BOOK_B }] };
            const mock = use({
                tables: {
                    books: [books, books],
                    book_types: [{ data: [{ book_id: BOOK_A }, { book_id: BOOK_B }, { book_id: BOOK_A }] }, { data: [{ book_id: BOOK_A }] }],
                },
            });
            expect(await areBooksVotable([BOOK_A, BOOK_B], [TYPE])).toBe(true);
            expect(await areBooksVotable([BOOK_A, BOOK_B], [TYPE])).toBe(false);
            expect(callsOf(mock.queries, "book_types", "in")).toEqual([
                ["book_id", [BOOK_A, BOOK_B]],
                ["type_id", [TYPE]],
            ]);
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

        it("帶出書籍所屬的系列名稱", async () => {
            const SERIES = "55555555-5555-4555-8555-555555555555";
            use({
                tables: {
                    votes: [{ data: [{ id: "v1", created_at: "", vote_items: [{ item: BOOK_A, note: null }, { item: BOOK_B, note: null }] }] }],
                    books: [{ data: [{ ...book(BOOK_A, "A"), series_id: SERIES }, book(BOOK_B, "B")] }],
                    series: [{ data: [{ id: SERIES, name: "某某" }] }],
                },
            });

            const results = await getVoteResults(CAMPAIGN);

            expect(results.entries.map((e) => [e.book?.title, e.seriesName])).toEqual([
                ["A", "某某"],
                ["B", null],
            ]);
        });

        it("系列票數是投過該系列的人數，同一人投了系列內多本只算一人", async () => {
            const SERIES = "55555555-5555-4555-8555-555555555555";
            use({
                tables: {
                    votes: [
                        {
                            data: [
                                { id: "v1", created_at: "", vote_items: [{ item: BOOK_A, note: null }, { item: BOOK_B, note: null }, { item: BOOK_C, note: null }] },
                                { id: "v2", created_at: "", vote_items: [{ item: BOOK_A, note: null }] },
                            ],
                        },
                    ],
                    books: [{ data: [{ ...book(BOOK_A, "A"), series_id: SERIES }, { ...book(BOOK_B, "B"), series_id: SERIES }, book(BOOK_C, "C")] }],
                    series: [{ data: [{ id: SERIES, name: "某某" }] }],
                },
            });

            expect((await getVoteResults(CAMPAIGN)).seriesVoters).toEqual({ [SERIES]: 2 });
        });

        it("沒有人投票時不查詢書籍", async () => {
            const mock = use({ tables: { votes: [{ data: [] }] } });
            expect(await getVoteResults(CAMPAIGN)).toEqual({ totalVoters: 0, entries: [], seriesVoters: {} });
            expect(mock.queries.some((q) => q.table === "books")).toBe(false);
        });
    });

    describe("後台管理", () => {
        const input = { title: "年度票選", text: "說明", voteLimit: 3, startTime: "2026-07-01T00:00:00.000Z", endTime: null, isPublic: true, bookTypeIds: [] };
        const record = { ...setting(CAMPAIGN, "type=vote, voteLimit=2", null, null), created_at: "2026-01-01", updated_at: "2026-01-01" };

        it("新增：設定寫進 config，說明文字寫進 description", async () => {
            const mock = use({ tables: { vote_settings: [{ data: record }] } });
            await createVoteSetting(input);
            expect(callsOf(mock.queries, "vote_settings", "insert")).toEqual([
                [{ title: "年度票選", description: "說明", config: "type=vote, voteLimit=3", start_time: "2026-07-01T00:00:00.000Z", end_time: null }],
            ]);
        });

        it("新增：沒有說明文字時 description 存 null", async () => {
            const mock = use({ tables: { vote_settings: [{ data: record }] } });
            await createVoteSetting({ ...input, text: "  " });
            expect(callsOf(mock.queries, "vote_settings", "insert")[0][0]).toMatchObject({ description: null, config: "type=vote, voteLimit=3" });
        });

        it("資料庫還沒有 config 欄位時，改用舊格式把設定與說明合併寫進 description", async () => {
            const mock = use({
                tables: {
                    vote_settings: [{ data: null, error: { message: "Could not find the 'config' column", code: "PGRST204" } }, { data: record }],
                },
            });
            expect(await createVoteSetting(input)).toEqual(record);
            expect(callsOf(mock.queries, "vote_settings", "insert", 1)).toEqual([
                [{ title: "年度票選", description: "type=vote, voteLimit=3\n說明", start_time: "2026-07-01T00:00:00.000Z", end_time: null }],
            ]);
        });

        it("新增不公開的活動：config 加上 public=false", async () => {
            const mock = use({ tables: { vote_settings: [{ data: record }] } });
            await createVoteSetting({ ...input, isPublic: false });
            expect(callsOf(mock.queries, "vote_settings", "insert")[0][0]).toMatchObject({ config: "type=vote, voteLimit=3, public=false", description: "說明" });
        });

        it("更新：回傳更新前後的完整資料列；活動不存在回傳 null 且不寫入", async () => {
            const after = { ...record, title: "年度票選" };
            use({ tables: { vote_settings: [{ data: record }, { data: after }] } });
            expect(await updateVoteSetting(CAMPAIGN, input)).toEqual({ before: record, after });

            const mock = use({ tables: { vote_settings: [{ data: null }] } });
            expect(await updateVoteSetting(CAMPAIGN, input)).toBeNull();
            expect(mock.queries).toHaveLength(1);
        });

        it("刪除：連同選票與選票項目一起刪除（項目 → 選票 → 活動），並回傳被刪除的完整資料列供還原", async () => {
            const votes = [
                { id: "v1", user_id: USER, vote_setting_id: CAMPAIGN, created_at: "2026-06-01" },
                { id: "v2", user_id: null, vote_setting_id: CAMPAIGN, created_at: "2026-06-02" },
            ];
            const items = [
                { id: "i1", vote_id: "v1", item: BOOK_A, note: "留言" },
                { id: "i2", vote_id: "v2", item: BOOK_B, note: null },
            ];
            const mock = use({
                tables: {
                    vote_settings: [{ data: record }, { data: null }],
                    votes: [{ data: votes }, { data: null }, { data: [] }],
                    vote_items: [{ data: items, count: 2 }, { data: null }],
                },
            });

            expect(await deleteVoteSetting(CAMPAIGN)).toEqual({ record, ballots: { votes, items } });

            const deletes = mock.queries.filter((q) => q.calls.some((c) => c.method === "delete")).map((q) => q.table);
            expect(deletes).toEqual(["vote_items", "votes", "vote_settings"]);
            expect(callsOf(mock.queries, "vote_items", "in", 1)).toEqual([["vote_id", ["v1", "v2"]]]);
            expect(callsOf(mock.queries, "votes", "in", 1)).toEqual([["id", ["v1", "v2"]]]);
        });

        it("刪除：選票項目沒有讀完整（備份不完整）時中止，什麼都不刪", async () => {
            const mock = use({
                tables: {
                    vote_settings: [{ data: record }],
                    votes: [{ data: [{ id: "v1" }] }],
                    vote_items: [{ data: [{ id: "i1", vote_id: "v1", item: BOOK_A }], count: 5 }],
                },
            });

            await expect(deleteVoteSetting(CAMPAIGN)).rejects.toThrow("incomplete");
            expect(mock.queries.some((q) => q.calls.some((c) => c.method === "delete"))).toBe(false);
        });

        it("刪除：選票項目刪除失敗時中止，不刪除選票與活動", async () => {
            const mock = use({
                tables: {
                    vote_settings: [{ data: record }],
                    votes: [{ data: [{ id: "v1" }] }],
                    vote_items: [{ data: [], count: 0 }, { data: null, error: { message: "fk failed" } }],
                },
            });

            await expect(deleteVoteSetting(CAMPAIGN)).rejects.toThrow("fk failed");
            expect(mock.queries.filter((q) => q.table !== "vote_items").some((q) => q.calls.some((c) => c.method === "delete"))).toBe(false);
        });

        it("刪除：活動不存在回傳 null", async () => {
            use({ tables: { vote_settings: [{ data: null }] } });
            expect(await deleteVoteSetting(CAMPAIGN)).toBeNull();
        });
    });

    describe("留言管理", () => {
        it("列出活動中非空白的留言，依書名排序", async () => {
            use({
                tables: {
                    votes: [
                        {
                            data: [
                                { vote_items: [{ id: "i1", item: BOOK_B, note: "B 的留言" }, { id: "i2", item: BOOK_A, note: "  " }] },
                                { vote_items: [{ id: "i3", item: BOOK_A, note: "A 的留言" }, { id: "i4", item: BOOK_B, note: null }] },
                            ],
                        },
                    ],
                    books: [{ data: [book(BOOK_A, "A"), book(BOOK_B, "B")] }],
                },
            });
            expect((await listCampaignNotes(CAMPAIGN)).map((n) => [n.itemId, n.book?.title, n.note])).toEqual([
                ["i3", "A", "A 的留言"],
                ["i1", "B", "B 的留言"],
            ]);
        });

        it("note 欄位尚未建立時回傳空清單", async () => {
            use({ tables: { votes: [{ data: null, error: { message: "column does not exist", code: "42703" } }] } });
            expect(await listCampaignNotes(CAMPAIGN)).toEqual([]);
        });

        it("移除：只清空 note，回傳更新前後的資料列", async () => {
            const before = { id: BOOK_C, vote_id: "v1", item: BOOK_A, note: "不當內容" };
            const after = { ...before, note: null };
            const mock = use({ tables: { vote_items: [{ data: before }, { data: after }] } });

            expect(await removeVoteNote(BOOK_C)).toEqual({ before, after });
            expect(callsOf(mock.queries, "vote_items", "update", 1)).toEqual([[{ note: null }]]);
            expect(callsOf(mock.queries, "vote_items", "eq", 1)).toEqual([["id", BOOK_C]]);
        });

        it("移除：項目不存在、本來就沒有留言或 ID 格式不對時不更新", async () => {
            const mock = use({ tables: { vote_items: [{ data: null }, { data: { id: BOOK_C, note: null } }] } });
            expect(await removeVoteNote(BOOK_C)).toBeNull();
            expect(await removeVoteNote(BOOK_C)).toBeNull();
            expect(await removeVoteNote("oops")).toBeNull();
            expect(mock.queries.some((q) => q.calls.some((c) => c.method === "update"))).toBe(false);
        });
    });
});
