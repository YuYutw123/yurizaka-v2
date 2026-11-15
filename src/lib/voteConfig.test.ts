import { describe, expect, it } from "vitest";
import { DEFAULT_VOTE_LIMIT, MAX_VOTE_LIMIT, getVoteStatus, isUuid, parseVoteConfig } from "./voteConfig";

describe("parseVoteConfig", () => {
    it("解析 `type=vote, voteLimit=3`", () => {
        expect(parseVoteConfig("type=vote, voteLimit=3")).toEqual({ type: "vote", voteLimit: 3, text: "" });
    });

    it("key 不分大小寫，允許等號兩側空白與全形逗號", () => {
        expect(parseVoteConfig("Type = Vote，VOTELIMIT = 5")).toMatchObject({ type: "vote", voteLimit: 5 });
    });

    it("設定以外的各行保留為說明文字", () => {
        const config = parseVoteConfig("type=vote, voteLimit=2\n選出你今年最喜歡的作品，每人兩票。\n\n歡迎分享！");
        expect(config.voteLimit).toBe(2);
        expect(config.text).toBe("選出你今年最喜歡的作品，每人兩票。\n\n歡迎分享！");
    });

    it("含有等號但不是整行設定的句子視為說明文字", () => {
        expect(parseVoteConfig("投票規則：一人一票, a=b 只是舉例").text).toBe("投票規則：一人一票, a=b 只是舉例");
    });

    it("沒有設定時使用預設值，type 視為 vote", () => {
        expect(parseVoteConfig(null)).toEqual({ type: "vote", voteLimit: DEFAULT_VOTE_LIMIT, text: "" });
        expect(parseVoteConfig("只有說明")).toEqual({ type: "vote", voteLimit: DEFAULT_VOTE_LIMIT, text: "只有說明" });
    });

    it("voteLimit 不合法時回到預設值，並限制在 1 ～ 上限之間", () => {
        expect(parseVoteConfig("voteLimit=abc").voteLimit).toBe(DEFAULT_VOTE_LIMIT);
        expect(parseVoteConfig("voteLimit=-3").voteLimit).toBe(DEFAULT_VOTE_LIMIT);
        expect(parseVoteConfig("voteLimit=0").voteLimit).toBe(1);
        expect(parseVoteConfig("voteLimit=999").voteLimit).toBe(MAX_VOTE_LIMIT);
    });

    it("保留其他 type，讓呼叫端排除非投票活動", () => {
        expect(parseVoteConfig("type=survey").type).toBe("survey");
    });
});

describe("getVoteStatus", () => {
    const now = new Date("2026-06-15T00:00:00Z");

    it("依開始與截止時間判斷", () => {
        expect(getVoteStatus("2026-07-01T00:00:00Z", "2026-07-31T00:00:00Z", now)).toBe("upcoming");
        expect(getVoteStatus("2026-06-01T00:00:00Z", "2026-06-30T00:00:00Z", now)).toBe("open");
        expect(getVoteStatus("2026-05-01T00:00:00Z", "2026-05-31T00:00:00Z", now)).toBe("ended");
    });

    it("截止時間當下即視為已結束", () => {
        expect(getVoteStatus(null, "2026-06-15T00:00:00Z", now)).toBe("ended");
    });

    it("未設定開始時間視為已開始，未設定截止時間視為不會結束", () => {
        expect(getVoteStatus(null, null, now)).toBe("open");
        expect(getVoteStatus(null, "2026-06-30T00:00:00Z", now)).toBe("open");
        expect(getVoteStatus("2026-06-01T00:00:00Z", null, now)).toBe("open");
    });
});

describe("isUuid", () => {
    it("只接受 uuid 字串", () => {
        expect(isUuid("0b1e7a5e-1c2d-4e5f-9a8b-123456789abc")).toBe(true);
        expect(isUuid("0b1e7a5e")).toBe(false);
        expect(isUuid("../../etc")).toBe(false);
        expect(isUuid(123)).toBe(false);
    });
});
