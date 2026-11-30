import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    requireAuth: vi.fn(),
    getVoteCampaign: vi.fn(),
    areBooksVotable: vi.fn(),
    castBallot: vi.fn(),
}));
vi.mock("@/server/requireAuth", () => ({ requireAuth: mocks.requireAuth }));
vi.mock("@/lib/repositories/voteRepository", () => ({
    getVoteCampaign: mocks.getVoteCampaign,
    areBooksVotable: mocks.areBooksVotable,
    castBallot: mocks.castBallot,
}));

import { POST } from "./route";
import { MAX_NOTE_LENGTH } from "@/lib/voteConfig";

const ID = "11111111-1111-4111-8111-111111111111";
const BOOK_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const BOOK_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const BOOK_C = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

const item = (bookId: string, note?: string) => ({ bookId, note });
const campaign = (status = "open", voteLimit = 2) => ({ id: ID, title: "活動", text: "", voteLimit, startTime: null, endTime: null, status, isPublic: true, bookTypeIds: [] as string[] });
const post = (body: unknown) =>
    POST(new Request(`http://localhost/api/votes/${ID}`, { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }), {
        params: Promise.resolve({ id: ID }),
    });

describe("POST /api/votes/[id]", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "viewer", is_suspended: false });
        mocks.getVoteCampaign.mockResolvedValue(campaign());
        mocks.areBooksVotable.mockResolvedValue(true);
        mocks.castBallot.mockResolvedValue("ok");
    });

    it("未登入回傳 401", async () => {
        mocks.requireAuth.mockRejectedValue(new Error("UNAUTHORIZED"));
        expect((await post({ items: [item(BOOK_A)] })).status).toBe(401);
        expect(mocks.castBallot).not.toHaveBeenCalled();
    });

    it("停權帳號回傳 403", async () => {
        mocks.requireAuth.mockResolvedValue({ id: "u1", role: "viewer", is_suspended: true });
        expect((await post({ items: [item(BOOK_A)] })).status).toBe(403);
        expect(mocks.castBallot).not.toHaveBeenCalled();
    });

    it("活動不存在或不公開回傳 404；一般使用者不以管理員身分查詢", async () => {
        mocks.getVoteCampaign.mockResolvedValue(null);
        expect((await post({ items: [item(BOOK_A)] })).status).toBe(404);
        expect(mocks.getVoteCampaign).toHaveBeenCalledWith(ID, expect.any(Date), false);
        expect(mocks.castBallot).not.toHaveBeenCalled();
    });

    it("管理員可以對不公開的活動投票", async () => {
        mocks.requireAuth.mockResolvedValue({ id: "a1", role: "admin", is_suspended: false });
        mocks.getVoteCampaign.mockResolvedValue({ ...campaign(), isPublic: false });
        expect((await post({ items: [item(BOOK_A)] })).status).toBe(200);
        expect(mocks.getVoteCampaign).toHaveBeenCalledWith(ID, expect.any(Date), true);
        expect(mocks.castBallot).toHaveBeenCalled();
    });

    it("尚未開始或已截止回傳 409，不寫入選票", async () => {
        mocks.getVoteCampaign.mockResolvedValue(campaign("upcoming"));
        expect((await post({ items: [item(BOOK_A)] })).status).toBe(409);
        mocks.getVoteCampaign.mockResolvedValue(campaign("ended"));
        expect((await post({ items: [item(BOOK_A)] })).status).toBe(409);
        expect(mocks.castBallot).not.toHaveBeenCalled();
    });

    it("選票內容不正確回傳 400", async () => {
        const bodies = [{}, { items: [] }, { items: "x" }, { items: [item("not-a-uuid")] }, { items: [BOOK_A] }, { items: [{ bookId: BOOK_A, note: 1 }] }, "not json"];
        for (const body of bodies) {
            expect((await post(body)).status).toBe(400);
        }
        expect(mocks.castBallot).not.toHaveBeenCalled();
    });

    it("超過 voteLimit 回傳 400", async () => {
        expect((await post({ items: [item(BOOK_A), item(BOOK_B), item(BOOK_C)] })).status).toBe(400);
        expect(mocks.castBallot).not.toHaveBeenCalled();
    });

    it("書籍不存在或已下架回傳 400", async () => {
        mocks.areBooksVotable.mockResolvedValue(false);
        expect((await post({ items: [item(BOOK_A)] })).status).toBe(400);
        expect(mocks.castBallot).not.toHaveBeenCalled();
    });

    it("活動有限制分類時，把允許的分類交給書籍驗證", async () => {
        const TYPE = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
        mocks.getVoteCampaign.mockResolvedValue({ ...campaign(), bookTypeIds: [TYPE] });
        await post({ items: [item(BOOK_A)] });
        expect(mocks.areBooksVotable).toHaveBeenCalledWith([BOOK_A], [TYPE]);
    });

    it("已投過回傳 409", async () => {
        mocks.castBallot.mockResolvedValue("already_voted");
        expect((await post({ items: [item(BOOK_A)] })).status).toBe(409);
    });

    it("投票成功：重複的書去除後寫入，備註去除前後空白，使用登入者自己的 ID", async () => {
        const res = await post({ items: [item(BOOK_A, "  很好看  "), item(BOOK_B, "   "), item(BOOK_A.toUpperCase(), "重複")] });
        expect(res.status).toBe(200);
        expect(mocks.castBallot).toHaveBeenCalledWith(ID, "u1", [
            { bookId: BOOK_A, note: "很好看" },
            { bookId: BOOK_B, note: null },
        ]);
    });

    it("備註超過字數上限回傳 400", async () => {
        expect((await post({ items: [item(BOOK_A, "字".repeat(MAX_NOTE_LENGTH))] })).status).toBe(200);
        expect((await post({ items: [item(BOOK_A, "字".repeat(MAX_NOTE_LENGTH + 1))] })).status).toBe(400);
        expect(mocks.castBallot).toHaveBeenCalledTimes(1);
    });

    it("資料庫錯誤回傳 500，不外洩錯誤訊息", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        mocks.castBallot.mockRejectedValue(new Error("db secret detail"));
        const res = await post({ items: [item(BOOK_A)] });
        expect(res.status).toBe(500);
        expect(JSON.stringify(await res.json())).not.toContain("db secret detail");
    });
});
