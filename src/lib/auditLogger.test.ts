import { beforeEach, describe, expect, it, vi } from "vitest";
import { callsOf, createSupabaseMock } from "../../test/supabaseMock";

const mockState = vi.hoisted(() => ({ client: null as unknown }));
vi.mock("@/lib/supabaseAdmin", () => ({ getSupabaseAdmin: () => mockState.client }));

import { rollbackAuditLog } from "./auditLogger";

const SETTING = { id: "s1", title: "年度票選", description: "type=vote, voteLimit=3", start_time: null, end_time: null };
const votes = [{ id: "v1", user_id: "u1", vote_setting_id: "s1", created_at: "2026-06-01" }];
const items = [{ id: "i1", vote_id: "v1", item: "book-a", note: "留言" }];
const deleteLog = (before: unknown) => ({ id: "log1", action_type: "DELETE", target_type: "vote_settings", target_id: "s1", before_data: before });

describe("rollbackAuditLog：還原被刪除的投票活動", () => {
    beforeEach(() => {
        mockState.client = null;
    });

    it("先放回活動（不含 _ballots），再依序放回選票與選票項目", async () => {
        const mock = createSupabaseMock({
            tables: {
                logs: [{ data: deleteLog({ ...SETTING, _ballots: { votes, items } }) }],
                // 第一次查詢：活動已不存在（硬刪除）；第二次：寫回活動
                vote_settings: [{ data: null }, { data: null }],
                votes: [{ data: null }],
                vote_items: [{ data: null }],
            },
        });
        mockState.client = mock.client;

        await rollbackAuditLog("log1");

        expect(callsOf(mock.queries, "vote_settings", "insert", 1)).toEqual([[SETTING]]);
        expect(callsOf(mock.queries, "votes", "insert")).toEqual([[votes]]);
        expect(callsOf(mock.queries, "vote_items", "insert")).toEqual([[items]]);
        const inserts = mock.queries.filter((q) => q.calls.some((c) => c.method === "insert")).map((q) => q.table);
        expect(inserts).toEqual(["vote_settings", "votes", "vote_items"]);
    });

    it("舊的紀錄沒有 _ballots 時只還原活動", async () => {
        const mock = createSupabaseMock({ tables: { logs: [{ data: deleteLog(SETTING) }], vote_settings: [{ data: null }, { data: null }] } });
        mockState.client = mock.client;

        await rollbackAuditLog("log1");

        expect(callsOf(mock.queries, "vote_settings", "insert", 1)).toEqual([[SETTING]]);
        expect(mock.queries.some((q) => q.table === "votes" || q.table === "vote_items")).toBe(false);
    });

    it("選票寫回失敗時回報錯誤，不繼續寫入選票項目", async () => {
        const mock = createSupabaseMock({
            tables: {
                logs: [{ data: deleteLog({ ...SETTING, _ballots: { votes, items } }) }],
                vote_settings: [{ data: null }, { data: null }],
                votes: [{ data: null, error: { message: "user no longer exists" } }],
            },
        });
        mockState.client = mock.client;

        await expect(rollbackAuditLog("log1")).rejects.toThrow("user no longer exists");
        expect(mock.queries.some((q) => q.table === "vote_items")).toBe(false);
    });
});
