import { describe, expect, it, vi } from "vitest";

const listFeedItems = vi.hoisted(() => vi.fn());
vi.mock("@/lib/repositories/homeRepository", () => ({ listFeedItems }));

import { GET } from "./route";
import { apiErrors } from "@/lib/strings";

const get = (query: string) => GET(new Request(`http://localhost/api/home/feed${query}`));

describe("GET /api/home/feed", () => {
    it("缺少 category 回傳 400", async () => {
        const res = await get("");
        expect(res.status).toBe(400);
        expect(await res.json()).toEqual({ error: apiErrors.missingField("category") });
        expect(listFeedItems).not.toHaveBeenCalled();
    });

    it("轉交分類與分頁參數", async () => {
        listFeedItems.mockResolvedValue({ items: [], total: 0 });
        const res = await get("?category=%E5%85%AC%E5%91%8A&page=3&size=8");
        expect(res.status).toBe(200);
        expect(listFeedItems).toHaveBeenCalledWith("公告", 3, 8);
    });

    it("頁碼與筆數有上下限，非法值使用預設", async () => {
        listFeedItems.mockResolvedValue({ items: [], total: 0 });
        await get("?category=a&page=-5&size=999");
        expect(listFeedItems).toHaveBeenLastCalledWith("a", 1, 50);
        await get("?category=a&page=abc&size=0");
        expect(listFeedItems).toHaveBeenLastCalledWith("a", 1, 4);
    });

    it("資料庫錯誤回傳 500", async () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        listFeedItems.mockRejectedValue(new Error("db"));
        const res = await get("?category=a");
        expect(res.status).toBe(500);
        expect(await res.json()).toEqual({ error: apiErrors.internal });
    });
});
