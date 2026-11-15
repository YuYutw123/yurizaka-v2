import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    requireAuth: vi.fn(),
    writeAuditLog: vi.fn(),
    listAdminVoteCampaigns: vi.fn(),
    createVoteSetting: vi.fn(),
    updateVoteSetting: vi.fn(),
    deleteVoteSetting: vi.fn(),
    listCampaignNotes: vi.fn(),
    removeVoteNote: vi.fn(),
}));
vi.mock("@/server/requireAuth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/lib/auditLogger", () => ({ writeAuditLog: mocks.writeAuditLog }));
vi.mock("@/lib/repositories/voteRepository", () => ({
    listAdminVoteCampaigns: mocks.listAdminVoteCampaigns,
    createVoteSetting: mocks.createVoteSetting,
    updateVoteSetting: mocks.updateVoteSetting,
    deleteVoteSetting: mocks.deleteVoteSetting,
    listCampaignNotes: mocks.listCampaignNotes,
    removeVoteNote: mocks.removeVoteNote,
}));

import { GET, POST } from "./route";
import { DELETE, PATCH } from "./[id]/route";
import { GET as GET_NOTES } from "./[id]/notes/route";
import { DELETE as DELETE_NOTE } from "./notes/[itemId]/route";

const ID = "11111111-1111-4111-8111-111111111111";
const body = { title: "年度票選", text: "", voteLimit: 3, startTime: null, endTime: null };
const params = { params: Promise.resolve({ id: ID }) };
const noteParams = { params: Promise.resolve({ itemId: "i1" }) };
const ballots = { votes: [{ id: "v1", user_id: "u9" }], items: [{ id: "i1", vote_id: "v1", item: "book", note: "留言" }] };
const req = (method: string, payload?: unknown) => new Request("http://localhost/api/admin/votes", { method, body: payload ? JSON.stringify(payload) : undefined });

const calls = {
    GET: () => GET(),
    POST: () => POST(req("POST", body)),
    PATCH: () => PATCH(req("PATCH", body), params),
    DELETE: () => DELETE(req("DELETE"), params),
    "GET notes": () => GET_NOTES(req("GET"), params),
    "DELETE note": () => DELETE_NOTE(req("DELETE"), noteParams),
};

describe("/api/admin/votes", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.requireAuth.mockResolvedValue({ id: "admin1", role: "admin", is_suspended: false });
        mocks.listAdminVoteCampaigns.mockResolvedValue([]);
        mocks.createVoteSetting.mockResolvedValue({ id: ID, title: "年度票選" });
        mocks.updateVoteSetting.mockResolvedValue({ before: { id: ID, title: "舊" }, after: { id: ID, title: "年度票選" } });
        mocks.deleteVoteSetting.mockResolvedValue({ record: { id: ID, title: "年度票選" }, ballots });
    });

    it.each(Object.keys(calls) as (keyof typeof calls)[])("%s：未登入 401，非 admin 或停權 403，都不會動到資料", async (method) => {
        mocks.requireAuth.mockRejectedValue(new Error("UNAUTHORIZED"));
        expect((await calls[method]()).status).toBe(401);

        for (const user of [
            { id: "u1", role: "editor", is_suspended: false },
            { id: "u1", role: "viewer", is_suspended: false },
            { id: "u1", role: "admin", is_suspended: true },
        ]) {
            mocks.requireAuth.mockResolvedValue(user);
            expect((await calls[method]()).status).toBe(403);
        }

        const guarded = [mocks.listAdminVoteCampaigns, mocks.createVoteSetting, mocks.updateVoteSetting, mocks.deleteVoteSetting, mocks.listCampaignNotes, mocks.removeVoteNote];
        for (const fn of [...guarded, mocks.writeAuditLog]) {
            expect(fn).not.toHaveBeenCalled();
        }
    });

    it("POST：內容不合法回傳 400", async () => {
        expect((await POST(req("POST", { ...body, title: "" }))).status).toBe(400);
        expect((await POST(req("POST", { ...body, voteLimit: 0 }))).status).toBe(400);
        expect(mocks.createVoteSetting).not.toHaveBeenCalled();
    });

    it("POST：新增並寫入稽核紀錄", async () => {
        const res = await POST(req("POST", body));
        expect(res.status).toBe(201);
        expect(mocks.createVoteSetting).toHaveBeenCalledWith({ ...body, isPublic: true, bookTypeIds: [] });
        expect(mocks.writeAuditLog).toHaveBeenCalledWith("admin1", "CREATE", "vote_settings", ID, null, { id: ID, title: "年度票選" });
    });

    it("PATCH：更新並記錄更新前後的資料；活動不存在回傳 404", async () => {
        expect((await PATCH(req("PATCH", body), params)).status).toBe(200);
        expect(mocks.writeAuditLog).toHaveBeenCalledWith("admin1", "UPDATE", "vote_settings", ID, { id: ID, title: "舊" }, { id: ID, title: "年度票選" });

        mocks.updateVoteSetting.mockResolvedValue(null);
        expect((await PATCH(req("PATCH", body), params)).status).toBe(404);
        expect(mocks.writeAuditLog).toHaveBeenCalledTimes(1);
    });

    it("DELETE：已有人投票也可以刪除，被刪除的選票存進稽核紀錄供還原；活動不存在回傳 404", async () => {
        const res = await DELETE(req("DELETE"), params);
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ ok: true, deletedVotes: 1 });
        expect(mocks.writeAuditLog).toHaveBeenCalledWith("admin1", "DELETE", "vote_settings", ID, { id: ID, title: "年度票選", _ballots: ballots }, null);

        mocks.deleteVoteSetting.mockResolvedValue(null);
        expect((await DELETE(req("DELETE"), params)).status).toBe(404);
        expect(mocks.writeAuditLog).toHaveBeenCalledTimes(1);
    });

    it("留言：列出活動的留言", async () => {
        mocks.listCampaignNotes.mockResolvedValue([{ itemId: "i1", book: null, note: "留言" }]);
        const res = await GET_NOTES(req("GET"), params);
        expect(await res.json()).toEqual({ notes: [{ itemId: "i1", book: null, note: "留言" }] });
        expect(mocks.listCampaignNotes).toHaveBeenCalledWith(ID);
    });

    it("留言：移除並記錄更新前後的資料（可還原）；找不到回傳 404", async () => {
        const before = { id: "i1", note: "不當內容" };
        const after = { id: "i1", note: null };
        mocks.removeVoteNote.mockResolvedValue({ before, after });
        expect((await DELETE_NOTE(req("DELETE"), noteParams)).status).toBe(200);
        expect(mocks.writeAuditLog).toHaveBeenCalledWith("admin1", "UPDATE", "vote_items", "i1", before, after);

        mocks.removeVoteNote.mockResolvedValue(null);
        expect((await DELETE_NOTE(req("DELETE"), noteParams)).status).toBe(404);
        expect(mocks.writeAuditLog).toHaveBeenCalledTimes(1);
    });
});
