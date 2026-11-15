import type { VoteStatus } from "@/types/vote";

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

export type VoteConfig = {
    /** 活動類型，未設定時視為 vote */
    type: string;
    voteLimit: number;
    /** 設定以外的說明文字 */
    text: string;
};

/**
 * 解析 vote_settings.description。活動設定以 `key=value` 寫在 description 裡，
 * 多組以逗號分隔，例如 `type=vote, voteLimit=3`。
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
