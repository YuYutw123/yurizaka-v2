/** Storage 圖片刪除的稽核紀錄 target_type（此類紀錄無法還原） */
export const STORAGE_TARGET_TYPE = "storage_objects";

/** 投票活動的稽核紀錄 target_type */
export const VOTE_SETTINGS_TARGET_TYPE = "vote_settings";

/**
 * 刪除投票活動時，before_data 除了活動本身的欄位，還會在這個 key 底下保存被一併刪除的選票，
 * 還原時用來把選票與留言放回去。這個 key 不是 vote_settings 的欄位，寫回資料表前必須拿掉。
 */
export const VOTE_BALLOTS_KEY = "_ballots";

/** 隨活動一起刪除的選票（votes）與選票項目（vote_items）的完整資料列 */
export type DeletedVoteBallots = {
    votes: Record<string, unknown>[];
    items: Record<string, unknown>[];
};
