import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    requireAuth: vi.fn(),
    canManageArticleImages: vi.fn(),
    listFolderImages: vi.fn(),
    deleteStorageImages: vi.fn(),
    writeAuditLog: vi.fn(),
}));
vi.mock("@/server/requireAuth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/server/articleImageAccess", () => ({ canManageArticleImages: mocks.canManageArticleImages }));
vi.mock("@/lib/auditLogger", () => ({ writeAuditLog: mocks.writeAuditLog }));
vi.mock("@/lib/repositories/storageImageRepository", () => ({
    listFolderImages: mocks.listFolderImages,
    deleteStorageImages: mocks.deleteStorageImages,
}));

import { DELETE, GET } from "./route";

const ID = "0b1e7a5e-1c2d-4e5f-9a8b-123456789abc";
const params = (id = ID) => ({ params: Promise.resolve({ id }) });
const del = (path: unknown, id = ID) =>
    DELETE(new Request(`http://localhost/api/articles/${id}/images`, { method: "DELETE", body: JSON.stringify({ path }) }), params(id));

describe("GET /api/articles/[id]/images", () => {
    beforeEach(() => {
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "writer" });
        mocks.canManageArticleImages.mockResolvedValue(true);
    });

    it("非 UUID 的 id 回傳 404", async () => {
        expect((await GET(new Request("http://x"), params("../../etc"))).status).toBe(404);
        expect(mocks.listFolderImages).not.toHaveBeenCalled();
    });

    it("沒有權限回傳 403", async () => {
        mocks.canManageArticleImages.mockResolvedValue(false);
        expect((await GET(new Request("http://x"), params())).status).toBe(403);
    });

    it("列出 articles/{id} 資料夾", async () => {
        mocks.listFolderImages.mockResolvedValue([{ path: `articles/${ID}/a.png` }]);
        const res = await GET(new Request("http://x"), params());
        expect(await res.json()).toEqual({ images: [{ path: `articles/${ID}/a.png` }] });
        expect(mocks.listFolderImages).toHaveBeenCalledWith(`articles/${ID}`);
    });
});

describe("DELETE /api/articles/[id]/images", () => {
    beforeEach(() => {
        mocks.canManageArticleImages.mockResolvedValue(true);
        mocks.deleteStorageImages.mockImplementation(async (paths: string[]) => paths);
    });

    it("作者可以刪除本文章資料夾內的圖片並寫入稽核紀錄", async () => {
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "writer" });
        const res = await del(`articles/${ID}/a.png`);
        expect(res.status).toBe(200);
        expect(mocks.deleteStorageImages).toHaveBeenCalledWith([`articles/${ID}/a.png`]);
        expect(mocks.writeAuditLog).toHaveBeenCalledWith("u1", "DELETE", "storage_objects", `articles/${ID}/a.png`, expect.any(Object), null);
    });

    it.each(["writer", "author"])("%s 不能刪除其他資料夾的圖片", async (role) => {
        mocks.requireAuth.mockResolvedValue({ id: "u1", role });
        expect((await del("posts/2026/09/a.png")).status).toBe(403);
        expect((await del(`articles/11111111-2222-4333-8444-555555555555/a.png`)).status).toBe(403);
        expect(mocks.deleteStorageImages).not.toHaveBeenCalled();
    });

    it.each(["admin", "editor"])("%s 可以刪除本文引用的舊路徑圖片", async (role) => {
        mocks.requireAuth.mockResolvedValue({ id: "u1", role });
        expect((await del("posts/2026/09/a.png")).status).toBe(200);
    });

    it.each([[null], [""], [`articles/${ID}/../x.png`]])("拒絕不合法的路徑 %o", async (path) => {
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "admin" });
        expect((await del(path)).status).toBe(400);
    });

    it("檔案不存在時不寫稽核紀錄", async () => {
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "admin" });
        mocks.deleteStorageImages.mockResolvedValue([]);
        const res = await del(`articles/${ID}/missing.png`);
        expect(await res.json()).toEqual({ deleted: [] });
        expect(mocks.writeAuditLog).not.toHaveBeenCalled();
    });
});
