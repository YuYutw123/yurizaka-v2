export type VoteStatus = "upcoming" | "open" | "ended";

/** 投票活動（vote_settings，description 內的設定已解析） */
export type VoteCampaign = {
    id: string;
    title: string | null;
    /** description 中設定以外的說明文字 */
    text: string;
    /** 每人最多可選幾本 */
    voteLimit: number;
    startTime: string | null;
    endTime: string | null;
    status: VoteStatus;
    /** 不公開的活動只有管理員看得到，不出現在探索頁，也不能投票 */
    isPublic: boolean;
    /** 可投票的書籍分類 ID（types.id）；空陣列代表不限分類 */
    bookTypeIds: string[];
};

/** 書籍分類（types） */
export type VoteBookType = { id: string; name: string };

/** 後台新增 / 編輯投票活動時送出的內容 */
export type VoteSettingInput = {
    title: string;
    /** 顯示在活動頁的說明文字（不含設定） */
    text: string;
    voteLimit: number;
    startTime: string | null;
    endTime: string | null;
    isPublic: boolean;
    bookTypeIds: string[];
};

/** 後台列表用：活動加上投票人數 */
export type AdminVoteCampaign = VoteCampaign & { voterCount: number };

/** 投票用到的書籍欄位 */
export type VoteBook = {
    id: string;
    title: string | null;
    author: string | null;
    isbn: string | null;
    image_url: string | null;
    series_id?: string | null;
};

/** 選票上的一本書與投票者寫的備註 */
export type VoteBallotItem = {
    book: VoteBook;
    note: string | null;
};

/** 使用者在某個活動投出的選票 */
export type VoteBallot = {
    votedAt: string;
    items: VoteBallotItem[];
};

/** 後台留言管理用：一則留言與它所屬的書 */
export type AdminVoteNote = {
    /** vote_items.id */
    itemId: string;
    book: VoteBook | null;
    note: string;
};

/** 送出選票時的一個項目 */
export type VoteSelection = {
    bookId: string;
    note: string | null;
};

export type VoteResultEntry = {
    bookId: string;
    /** 書籍已不存在時為 null */
    book: VoteBook | null;
    count: number;
    /** 所屬系列（沒有系列或查不到名稱時為 null） */
    seriesId: string | null;
    seriesName: string | null;
    /** 投票者寫的備註（匿名，不含空白備註） */
    notes: string[];
};

export type VoteResults = {
    totalVoters: number;
    entries: VoteResultEntry[];
    /** 系列 ID → 投過該系列任一本書的人數 */
    seriesVoters: Record<string, number>;
};
