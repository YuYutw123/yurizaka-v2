import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    requireAuth: vi.fn(),
    createSeries: vi.fn(),
    listSeries: vi.fn(),
    writeAuditLog: vi.fn(),
}));
vi.mock("@/server/requireAuth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/lib/auditLogger", () => ({ writeAuditLog: mocks.writeAuditLog }));
vi.mock("@/lib/repositories/seriesRepository", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/lib/repositories/seriesRepository")>()),
    createSeries: mocks.createSeries,
    listSeries: mocks.listSeries,
}));

import { GET, POST } from "./route";

const post = (body: unknown) => POST(new Request("http://localhost/api/series", { method: "POST", body: JSON.stringify(body) }));

describe("/api/series", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "editor", is_suspended: false });
    });

    it("未登入 401、一般使用者 403、停權 403", async () => {
        mocks.requireAuth.mockRejectedValue(new Error("UNAUTHORIZED"));
        expect((await GET()).status).toBe(401);
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "viewer", is_suspended: false });
        expect((await GET()).status).toBe(403);
        expect((await post({ name: "甲" })).status).toBe(403);
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "admin", is_suspended: true });
        expect((await post({ name: "甲" })).status).toBe(403);
        expect(mocks.createSeries).not.toHaveBeenCalled();
    });

    it("新增系列：名稱無效 400、重複 409、成功寫入稽核紀錄", async () => {
        expect((await post({ name: "  " })).status).toBe(400);

        mocks.createSeries.mockResolvedValue("exists");
        expect((await post({ name: "甲" })).status).toBe(409);

        mocks.createSeries.mockResolvedValue({ id: "s1", name: "甲" });
        const res = await post({ name: " 甲 " });
        expect(res.status).toBe(200);
        expect(mocks.createSeries).toHaveBeenLastCalledWith("甲");
        expect(mocks.writeAuditLog).toHaveBeenCalledWith("u1", "CREATE", "series", "s1", null, { id: "s1", name: "甲" });
    });
});
