import { describe, expect, it } from "vitest";
import { DEFAULT_VOTE_LIMIT, MAX_VOTE_LIMIT, MAX_VOTE_TITLE_LENGTH, buildVoteDescription, getVoteStatus, isUuid, parseVoteConfig, parseVoteSettingInput, isVoteShortId, voteHref, buildVoteConfig, parseVoteSetting } from "./voteConfig";

describe("parseVoteConfig", () => {
    it("解析 `type=vote, voteLimit=3`", () => {
        expect(parseVoteConfig("type=vote, voteLimit=3")).toEqual({ type: "vote", voteLimit: 3, isPublic: true, bookTypeIds: [], text: "" });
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
        expect(parseVoteConfig(null)).toEqual({ type: "vote", voteLimit: DEFAULT_VOTE_LIMIT, isPublic: true, bookTypeIds: [], text: "" });
        expect(parseVoteConfig("只有說明")).toEqual({ type: "vote", voteLimit: DEFAULT_VOTE_LIMIT, isPublic: true, bookTypeIds: [], text: "只有說明" });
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

describe("buildVoteDescription", () => {
    it("組出的 description 可以被 parseVoteConfig 還原", () => {
        expect(buildVoteDescription(3, "")).toBe("type=vote, voteLimit=3");
        const description = buildVoteDescription(5, "  第一行\n第二行  ");
        expect(description).toBe("type=vote, voteLimit=5\n第一行\n第二行");
        expect(parseVoteConfig(description)).toEqual({ type: "vote", voteLimit: 5, isPublic: true, bookTypeIds: [], text: "第一行\n第二行" });
    });

    it("不公開的活動加上 public=false，讀回來是不公開", () => {
        const description = buildVoteDescription(3, "說明", false);
        expect(description).toBe("type=vote, voteLimit=3, public=false\n說明");
        expect(parseVoteConfig(description)).toMatchObject({ isPublic: false, text: "說明" });
        expect(parseVoteConfig("type=vote, public=true").isPublic).toBe(true);
    });
});

describe("限制可投票的書籍分類（bookTypes）", () => {
    const TYPE_A = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
    const TYPE_B = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee";

    it("以分類 ID 寫入 description，讀回來相同；不是 uuid 的值會被忽略", () => {
        const description = buildVoteDescription(3, "說明", true, [TYPE_A, TYPE_B]);
        expect(description).toBe(`type=vote, voteLimit=3, bookTypes=${TYPE_A}|${TYPE_B}\n說明`);
        expect(parseVoteConfig(description)).toMatchObject({ bookTypeIds: [TYPE_A, TYPE_B], voteLimit: 3, text: "說明" });
        expect(parseVoteConfig(`bookTypes=${TYPE_A}|oops|${TYPE_A}`).bookTypeIds).toEqual([TYPE_A]);
    });

    it("後台輸入：未提供視為不限，必須是分類 ID 的陣列，重複的會去除", () => {
        const valid = { title: "活動", voteLimit: 1 };
        expect(parseVoteSettingInput(valid)).toMatchObject({ input: { bookTypeIds: [] } });
        expect(parseVoteSettingInput({ ...valid, bookTypeIds: [TYPE_A, TYPE_A.toUpperCase(), TYPE_B] })).toMatchObject({ input: { bookTypeIds: [TYPE_A, TYPE_B] } });
        expect(parseVoteSettingInput({ ...valid, bookTypeIds: ["中文代理漫畫"] })).toEqual({ error: "bookTypes" });
        expect(parseVoteSettingInput({ ...valid, bookTypeIds: TYPE_A })).toEqual({ error: "bookTypes" });
    });
});

describe("parseVoteSettingInput", () => {
    const valid = { title: " 年度票選 ", text: " 說明 ", voteLimit: 3, startTime: "2026-07-01T00:00:00+08:00", endTime: "2026-07-31T23:59:00+08:00" };

    it("去除前後空白，時間統一轉成 ISO 格式", () => {
        expect(parseVoteSettingInput(valid)).toEqual({
            input: { title: "年度票選", text: "說明", voteLimit: 3, startTime: "2026-06-30T16:00:00.000Z", endTime: "2026-07-31T15:59:00.000Z", isPublic: true, bookTypeIds: [] },
        });
    });

    it("只有明確傳入 isPublic: false 才是不公開", () => {
        expect(parseVoteSettingInput({ ...valid, isPublic: false })).toMatchObject({ input: { isPublic: false } });
        expect(parseVoteSettingInput({ ...valid, isPublic: "false" })).toMatchObject({ input: { isPublic: true } });
    });

    it("時間可以留空", () => {
        expect(parseVoteSettingInput({ ...valid, startTime: "", endTime: null })).toMatchObject({ input: { startTime: null, endTime: null } });
    });

    it("回報第一個不合法的欄位", () => {
        expect(parseVoteSettingInput(null)).toEqual({ error: "title" });
        expect(parseVoteSettingInput({ ...valid, title: "   " })).toEqual({ error: "title" });
        expect(parseVoteSettingInput({ ...valid, title: "字".repeat(MAX_VOTE_TITLE_LENGTH + 1) })).toEqual({ error: "titleTooLong" });
        expect(parseVoteSettingInput({ ...valid, text: "字".repeat(2001) })).toEqual({ error: "textTooLong" });
        for (const voteLimit of [0, MAX_VOTE_LIMIT + 1, 1.5, "3", undefined]) {
            expect(parseVoteSettingInput({ ...valid, voteLimit })).toEqual({ error: "voteLimit" });
        }
        expect(parseVoteSettingInput({ ...valid, startTime: "not a date" })).toEqual({ error: "time" });
        expect(parseVoteSettingInput({ ...valid, endTime: 123 })).toEqual({ error: "time" });
        expect(parseVoteSettingInput({ ...valid, endTime: valid.startTime })).toEqual({ error: "timeOrder" });
    });
});

describe("活動頁網址", () => {
    it("使用 ID 前 8 碼大寫", () => {
        expect(voteHref("73137ce8-3b51-4b5c-bcda-df8137ba1a2c")).toBe("/votes/73137CE8");
    });

    it("短代碼只接受 8 個十六進位字元", () => {
        expect(isVoteShortId("73137CE8")).toBe(true);
        expect(isVoteShortId("73137ce8")).toBe(true);
        expect(isVoteShortId("73137CE")).toBe(false);
        expect(isVoteShortId("73137CEZ")).toBe(false);
        expect(isVoteShortId("../../etc")).toBe(false);
    });
});

describe("parseVoteSetting（設定在 config、說明在 description）", () => {
    it("config 有值時只從 config 讀設定，description 原樣當成說明文字", () => {
        const config = buildVoteConfig(3, false);
        expect(config).toBe("type=vote, voteLimit=3, public=false");
        expect(parseVoteSetting({ config, description: "第一行\nvoteLimit=9\ntype=survey" })).toEqual({
            type: "vote",
            voteLimit: 3,
            isPublic: false,
            bookTypeIds: [],
            text: "第一行\nvoteLimit=9\ntype=survey",
        });
    });

    it("config 是空的（舊資料或欄位尚未建立）時沿用舊格式，從 description 解析", () => {
        for (const config of [null, undefined, "", "  "]) {
            expect(parseVoteSetting({ config, description: "type=vote, voteLimit=5\n說明" })).toMatchObject({ voteLimit: 5, text: "說明" });
        }
    });
});
