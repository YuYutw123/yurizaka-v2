import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ requireAuth: vi.fn(), listPublishers: vi.fn() }));
vi.mock("@/server/requireAuth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/lib/repositories/publisherRepository", () => ({ listPublishers: mocks.listPublishers }));

import { GET } from "./route";

describe("GET /api/books/publishers", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "editor", is_suspended: false });
        mocks.listPublishers.mockResolvedValue([{ name: "東立", count: 2 }]);
    });

    it("未登入 401、一般使用者 403", async () => {
        mocks.requireAuth.mockRejectedValue(new Error("UNAUTHORIZED"));
        expect((await GET()).status).toBe(401);
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "viewer", is_suspended: false });
        expect((await GET()).status).toBe(403);
        expect(mocks.listPublishers).not.toHaveBeenCalled();
    });

    it("編輯者取得出版社清單", async () => {
        const res = await GET();
        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ publishers: [{ name: "東立", count: 2 }] });
    });
});
