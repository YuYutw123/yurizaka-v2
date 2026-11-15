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
};

/** 投票用到的書籍欄位 */
export type VoteBook = {
    id: string;
    title: string | null;
    author: string | null;
    isbn: string | null;
    image_url: string | null;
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
    /** 投票者寫的備註（匿名，不含空白備註） */
    notes: string[];
};

export type VoteResults = {
    totalVoters: number;
    entries: VoteResultEntry[];
};
