import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    requireAuth: vi.fn(),
    listStorageImages: vi.fn(),
    deleteStorageImages: vi.fn(),
    writeAuditLog: vi.fn(),
}));
vi.mock("@/server/requireAuth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/lib/auditLogger", () => ({ writeAuditLog: mocks.writeAuditLog }));
vi.mock("@/lib/repositories/storageImageRepository", () => ({
    listStorageImages: mocks.listStorageImages,
    deleteStorageImages: mocks.deleteStorageImages,
}));

import { DELETE, GET } from "./route";
import { STORAGE_TARGET_TYPE } from "@/lib/auditTargets";

const admin = { id: "admin-1", role: "admin" };
const del = (body: unknown) =>
    DELETE(new Request("http://localhost/api/admin/images", { method: "DELETE", body: JSON.stringify(body) }));

describe("/api/admin/images 權限", () => {
    it("未登入回傳 401", async () => {
        mocks.requireAuth.mockRejectedValue(new Error("UNAUTHORIZED"));
        expect((await GET()).status).toBe(401);
        expect((await del({ paths: ["a.png"] })).status).toBe(401);
    });

    it.each(["editor", "author", "writer", "viewer"])("%s 不能使用（僅限 admin）", async (role) => {
        mocks.requireAuth.mockResolvedValue({ id: "u", role });
        expect((await GET()).status).toBe(403);
        expect((await del({ paths: ["a.png"] })).status).toBe(403);
        expect(mocks.deleteStorageImages).not.toHaveBeenCalled();
    });
});

describe("DELETE /api/admin/images", () => {
    beforeEach(() => {
        mocks.requireAuth.mockResolvedValue(admin);
        mocks.listStorageImages.mockResolvedValue({
            bucket: "article_images",
            images: [{ path: "posts/a.png", size: 10, mimeType: "image/png", url: "https://img/a.png", usages: [] }],
        });
    });

    it.each([
        { label: "沒有 paths", body: {} },
        { label: "空陣列", body: { paths: [] } },
        { label: "路徑跳脫", body: { paths: ["../secret"] } },
        { label: "超過 100 張", body: { paths: Array.from({ length: 101 }, (_, i) => `${i}.png`) } },
    ])("拒絕不合法的請求：$label", async ({ body }) => {
        expect((await del(body)).status).toBe(400);
        expect(mocks.deleteStorageImages).not.toHaveBeenCalled();
    });

    it("刪除並為每個實際刪除的檔案寫入稽核紀錄", async () => {
        mocks.deleteStorageImages.mockResolvedValue(["posts/a.png"]);
        const res = await del({ paths: ["posts/a.png", "posts/a.png", "posts/missing.png"] });

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({ deleted: ["posts/a.png"] });
        // 重複路徑會去重
        expect(mocks.deleteStorageImages).toHaveBeenCalledWith(["posts/a.png", "posts/missing.png"]);
        expect(mocks.writeAuditLog).toHaveBeenCalledTimes(1);
        expect(mocks.writeAuditLog).toHaveBeenCalledWith(
            "admin-1",
            "DELETE",
            STORAGE_TARGET_TYPE,
            "posts/a.png",
            expect.objectContaining({ path: "posts/a.png", size: 10, usages: [] }),
            null,
        );
    });
});
