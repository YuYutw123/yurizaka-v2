import type { VoteSettingInput, VoteStatus } from "@/types/vote";

/** 未設定 voteLimit 時每人可選的數量 */
export const DEFAULT_VOTE_LIMIT = 1;
/** voteLimit 的上限，避免設定錯誤造成一張選票塞入大量項目 */
export const MAX_VOTE_LIMIT = 20;
/** vote_settings 中屬於投票活動的 type */
export const VOTE_TYPE = "vote";

/** 每本書的投票備註字數上限 */
export const MAX_NOTE_LENGTH = 200;

/** 備註去除前後空白；空字串視為沒有備註 */
export function normalizeNote(note: unknown): string | null {
    return typeof note === "string" && note.trim() ? note.trim() : null;
}

const PAIR = /^([A-Za-z]\w*)\s*=\s*(.*)$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
    return typeof value === "string" && UUID.test(value);
}

const SHORT_ID = /^[0-9a-f]{8}$/i;

/** 活動頁網址用的短代碼：活動 ID 的前 8 碼大寫（與書單、沒有 ISBN 的書相同做法） */
export function voteShortId(id: string): string {
    return id.slice(0, 8).toUpperCase();
}

/** 活動頁網址 */
export function voteHref(id: string): string {
    return `/votes/${voteShortId(id)}`;
}

/** 網址上的值是不是短代碼（8 個十六進位字元） */
export function isVoteShortId(value: unknown): value is string {
    return typeof value === "string" && SHORT_ID.test(value);
}

export type VoteConfig = {
    /** 活動類型，未設定時視為 vote */
    type: string;
    voteLimit: number;
    /** `public=false` 時為不公開，未設定視為公開 */
    isPublic: boolean;
    /** `bookTypes=<id>|<id>`：可投票的書籍分類 ID，未設定（空陣列）代表不限 */
    bookTypeIds: string[];
    /** 設定以外的說明文字 */
    text: string;
};

const FALSE_VALUES = new Set(["false", "0", "no", "off"]);

/**
 * 解析 vote_settings.description。活動設定以 `key=value` 寫在 description 裡，
 * 多組以逗號分隔，例如 `type=vote, voteLimit=3`；不公開的活動再加上 `public=false`，
 * 限制可投票的書籍分類時加上 `bookTypes=<分類 ID>|<分類 ID>`（用 ID 而不是名稱，分類改名或名稱含逗號都不受影響）。
 * 整行都是 key=value 的才當成設定，其餘各行保留為活動說明文字。
 */
export function parseVoteConfig(description: string | null | undefined): VoteConfig {
    const values: Record<string, string> = {};
    const textLines: string[] = [];

    for (const line of (description ?? "").split(/\r?\n/)) {
        const parts = line
            .split(/[,，]/)
            .map((part) => part.trim())
            .filter(Boolean);
        const pairs = parts.map((part) => PAIR.exec(part));
        if (parts.length > 0 && pairs.every(Boolean)) {
            for (const pair of pairs) {
                if (pair) values[pair[1].toLowerCase()] = pair[2].trim();
            }
        } else {
            textLines.push(line);
        }
    }

    const limit = /^\d{1,3}$/.test(values.votelimit ?? "") ? Number(values.votelimit) : DEFAULT_VOTE_LIMIT;
    return {
        type: (values.type || VOTE_TYPE).toLowerCase(),
        voteLimit: Math.min(Math.max(1, limit), MAX_VOTE_LIMIT),
        isPublic: !FALSE_VALUES.has((values.public ?? "").toLowerCase()),
        bookTypeIds: [...new Set((values.booktypes ?? "").split("|").map((id) => id.trim().toLowerCase()).filter(isUuid))],
        text: textLines.join("\n").trim(),
    };
}

/** 依開始 / 截止時間判斷活動狀態；未設定開始時間視為已開始，未設定截止時間視為不會結束 */
export function getVoteStatus(startTime: string | null, endTime: string | null, now: Date = new Date()): VoteStatus {
    const start = startTime ? new Date(startTime).getTime() : NaN;
    const end = endTime ? new Date(endTime).getTime() : NaN;
    if (!Number.isNaN(end) && now.getTime() >= end) return "ended";
    if (!Number.isNaN(start) && now.getTime() < start) return "upcoming";
    return "open";
}

/** 活動標題與說明文字的長度上限 */
export const MAX_VOTE_TITLE_LENGTH = 100;
export const MAX_VOTE_TEXT_LENGTH = 2000;

/** 把設定與說明文字組回 vote_settings.description（parseVoteConfig 的反向） */
export function buildVoteDescription(voteLimit: number, text: string, isPublic: boolean = true, bookTypeIds: string[] = []): string {
    const parts = [`type=${VOTE_TYPE}`, `voteLimit=${voteLimit}`];
    if (!isPublic) parts.push("public=false");
    if (bookTypeIds.length > 0) parts.push(`bookTypes=${bookTypeIds.join("|")}`);
    const config = parts.join(", ");
    return text.trim() ? `${config}\n${text.trim()}` : config;
}

/** 一個活動最多可以限制幾個書籍分類 */
export const MAX_VOTE_BOOK_TYPES = 50;

export type VoteSettingError = "title" | "titleTooLong" | "textTooLong" | "voteLimit" | "time" | "timeOrder" | "bookTypes";

/** 時間欄位：空值為 null，其餘必須是可解析的日期字串，統一轉成 ISO 格式 */
function parseTime(value: unknown): string | null | undefined {
    if (value == null || value === "") return null;
    if (typeof value !== "string") return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/** 驗證後台送出的活動內容；不合法時回傳第一個錯誤 */
export function parseVoteSettingInput(body: unknown): { input: VoteSettingInput } | { error: VoteSettingError } {
    const raw = (body ?? {}) as Record<string, unknown>;

    const title = typeof raw.title === "string" ? raw.title.trim() : "";
    if (!title) return { error: "title" };
    if (title.length > MAX_VOTE_TITLE_LENGTH) return { error: "titleTooLong" };

    const text = typeof raw.text === "string" ? raw.text.trim() : "";
    if (text.length > MAX_VOTE_TEXT_LENGTH) return { error: "textTooLong" };

    const voteLimit = raw.voteLimit;
    if (typeof voteLimit !== "number" || !Number.isInteger(voteLimit) || voteLimit < 1 || voteLimit > MAX_VOTE_LIMIT) return { error: "voteLimit" };

    const startTime = parseTime(raw.startTime);
    const endTime = parseTime(raw.endTime);
    if (startTime === undefined || endTime === undefined) return { error: "time" };
    if (startTime && endTime && new Date(endTime).getTime() <= new Date(startTime).getTime()) return { error: "timeOrder" };

    // 未提供視為不限分類；提供時必須是分類 ID 的陣列
    const rawTypes = raw.bookTypeIds ?? [];
    if (!Array.isArray(rawTypes) || !rawTypes.every(isUuid) || rawTypes.length > MAX_VOTE_BOOK_TYPES) return { error: "bookTypes" };
    const bookTypeIds = [...new Set(rawTypes.map((id) => id.toLowerCase()))];

    // 只有明確傳入 false 才設為不公開
    return { input: { title, text, voteLimit, startTime, endTime, isPublic: raw.isPublic !== false, bookTypeIds } };
}
