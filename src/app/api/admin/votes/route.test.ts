import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    requireAuth: vi.fn(),
    writeAuditLog: vi.fn(),
    listAdminVoteCampaigns: vi.fn(),
    createVoteSetting: vi.fn(),
    updateVoteSetting: vi.fn(),
    deleteVoteSetting: vi.fn(),
}));
vi.mock("@/server/requireAuth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/lib/auditLogger", () => ({ writeAuditLog: mocks.writeAuditLog }));
vi.mock("@/lib/repositories/voteRepository", () => ({
    listAdminVoteCampaigns: mocks.listAdminVoteCampaigns,
    createVoteSetting: mocks.createVoteSetting,
    updateVoteSetting: mocks.updateVoteSetting,
    deleteVoteSetting: mocks.deleteVoteSetting,
}));

import { GET, POST } from "./route";
import { DELETE, PATCH } from "./[id]/route";

const ID = "11111111-1111-4111-8111-111111111111";
const body = { title: "年度票選", text: "", voteLimit: 3, startTime: null, endTime: null };
const params = { params: Promise.resolve({ id: ID }) };
const req = (method: string, payload?: unknown) => new Request("http://localhost/api/admin/votes", { method, body: payload ? JSON.stringify(payload) : undefined });

const calls = {
    GET: () => GET(),
    POST: () => POST(req("POST", body)),
    PATCH: () => PATCH(req("PATCH", body), params),
    DELETE: () => DELETE(req("DELETE"), params),
};

describe("/api/admin/votes", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.requireAuth.mockResolvedValue({ id: "admin1", role: "admin", is_suspended: false });
        mocks.listAdminVoteCampaigns.mockResolvedValue([]);
        mocks.createVoteSetting.mockResolvedValue({ id: ID, title: "年度票選" });
        mocks.updateVoteSetting.mockResolvedValue({ before: { id: ID, title: "舊" }, after: { id: ID, title: "年度票選" } });
        mocks.deleteVoteSetting.mockResolvedValue({ record: { id: ID, title: "年度票選" }, deletedVotes: 3 });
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

        for (const fn of [mocks.listAdminVoteCampaigns, mocks.createVoteSetting, mocks.updateVoteSetting, mocks.deleteVoteSetting, mocks.writeAuditLog]) {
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

    it("DELETE：已有人投票也可以刪除，稽核紀錄只保留活動本身；活動不存在回傳 404", async () => {
        const res = await DELETE(req("DELETE"), params);
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ ok: true, deletedVotes: 3 });
        expect(mocks.writeAuditLog).toHaveBeenCalledWith("admin1", "DELETE", "vote_settings", ID, { id: ID, title: "年度票選" }, null);

        mocks.deleteVoteSetting.mockResolvedValue(null);
        expect((await DELETE(req("DELETE"), params)).status).toBe(404);
        expect(mocks.writeAuditLog).toHaveBeenCalledTimes(1);
    });
});
