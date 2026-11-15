import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { VOTE_TYPE, getVoteStatus, isUuid, normalizeNote, parseVoteConfig } from "@/lib/voteConfig";
import type { VoteBallot, VoteBallotItem, VoteBook, VoteCampaign, VoteResults, VoteSelection, VoteStatus } from "@/types/vote";

type SettingRow = {
    id: string;
    title: string | null;
    description: string | null;
    start_time: string | null;
    end_time: string | null;
};

type BallotRow = { id: string; created_at: string; vote_items: { item: string | null; note?: string | null }[] | null };
type QueryError = { message: string; code?: string } | null;

const BALLOT_COLUMNS = "id, created_at, vote_items(item, note)";
const BALLOT_COLUMNS_WITHOUT_NOTE = "id, created_at, vote_items(item)";
/** PostgreSQL：欄位不存在 */
const UNDEFINED_COLUMN = "42703";

/**
 * 讀取選票。vote_items.note 欄位尚未建立的資料庫（還沒執行 ALTER TABLE）會回「欄位不存在」，
 * 這時改成不讀備註，讓活動頁與結果仍能顯示。
 */
async function readBallots(run: (columns: string) => PromiseLike<{ data: unknown; error: QueryError }>): Promise<BallotRow[]> {
    let result = await run(BALLOT_COLUMNS);
    if (result.error?.code === UNDEFINED_COLUMN) result = await run(BALLOT_COLUMNS_WITHOUT_NOTE);
    if (result.error) throw new Error(result.error.message);
    return (result.data ?? []) as BallotRow[];
}

const SETTING_COLUMNS = "id, title, description, start_time, end_time";
const BOOK_COLUMNS = "id, title, author, isbn, image_url";
const PAGE_SIZE = 1000;
const STATUS_ORDER: Record<VoteStatus, number> = { open: 0, upcoming: 1, ended: 2 };

/** description 的 type 不是 vote 的不屬於投票活動，回傳 null */
function toCampaign(row: SettingRow, now: Date): VoteCampaign | null {
    const config = parseVoteConfig(row.description);
    if (config.type !== VOTE_TYPE) return null;
    return {
        id: row.id,
        title: row.title,
        text: config.text,
        voteLimit: config.voteLimit,
        startTime: row.start_time,
        endTime: row.end_time,
        status: getVoteStatus(row.start_time, row.end_time, now),
    };
}

/** 所有投票活動：進行中 → 即將開始 → 已結束，同狀態依開始時間新到舊 */
export async function listVoteCampaigns(now: Date = new Date()): Promise<VoteCampaign[]> {
    const { data, error } = await getSupabaseAdmin()
        .from("vote_settings")
        .select(SETTING_COLUMNS)
        .order("start_time", { ascending: false, nullsFirst: false });
    if (error) throw new Error(error.message);

    return ((data ?? []) as SettingRow[])
        .map((row) => toCampaign(row, now))
        .filter((campaign): campaign is VoteCampaign => campaign !== null)
        .map((campaign, index) => ({ campaign, index }))
        .sort((a, b) => STATUS_ORDER[a.campaign.status] - STATUS_ORDER[b.campaign.status] || a.index - b.index)
        .map(({ campaign }) => campaign);
}

export async function getVoteCampaign(id: string, now: Date = new Date()): Promise<VoteCampaign | null> {
    // id 來自網址，不是 uuid 就不查詢（否則資料庫會回型別錯誤）
    if (!isUuid(id)) return null;
    const { data, error } = await getSupabaseAdmin().from("vote_settings").select(SETTING_COLUMNS).eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return data ? toCampaign(data as SettingRow, now) : null;
}

/** 活動的投票人數 */
export async function countVoters(campaignId: string): Promise<number> {
    const { count, error } = await getSupabaseAdmin()
        .from("votes")
        .select("id", { count: "exact", head: true })
        .eq("vote_setting_id", campaignId);
    if (error) throw new Error(error.message);
    return count ?? 0;
}

/** 依 ID 取得書籍（含已下架的，讓舊選票與結果仍能顯示書名），以 id 為 key */
async function getBooksById(ids: string[]): Promise<Map<string, VoteBook>> {
    const books = new Map<string, VoteBook>();
    const valid = [...new Set(ids.filter(isUuid))];
    // 分批查詢，避免 in() 的網址過長
    for (let i = 0; i < valid.length; i += 200) {
        const { data, error } = await getSupabaseAdmin()
            .from("books")
            .select(BOOK_COLUMNS)
            .in("id", valid.slice(i, i + 200));
        if (error) throw new Error(error.message);
        for (const book of (data ?? []) as VoteBook[]) books.set(book.id, book);
    }
    return books;
}

/** 這些書是否都存在且未下架（投票前驗證） */
export async function areBooksVotable(bookIds: string[]): Promise<boolean> {
    if (bookIds.length === 0 || !bookIds.every(isUuid)) return false;
    const { data, error } = await getSupabaseAdmin().from("books").select("id").in("id", bookIds).is("deleted_at", null);
    if (error) throw new Error(error.message);
    return new Set(((data ?? []) as { id: string }[]).map((row) => row.id)).size === new Set(bookIds).size;
}

/** 選票上的書與備註；同一張選票重複的書只留第一筆 */
function ballotSelections(row: BallotRow): VoteSelection[] {
    const seen = new Set<string>();
    const selections: VoteSelection[] = [];
    for (const { item, note } of row.vote_items ?? []) {
        if (!item || seen.has(item)) continue;
        seen.add(item);
        selections.push({ bookId: item, note: normalizeNote(note) });
    }
    return selections;
}

/** 使用者在這個活動的選票；沒投過回傳 null */
export async function getUserBallot(campaignId: string, userId: string): Promise<VoteBallot | null> {
    const rows = await readBallots((columns) =>
        getSupabaseAdmin()
            .from("votes")
            .select(columns)
            .eq("vote_setting_id", campaignId)
            .eq("user_id", userId)
            .order("created_at", { ascending: true })
            .order("id", { ascending: true })
            .limit(1),
    );

    const row = rows[0];
    if (!row) return null;
    const selections = ballotSelections(row);
    const books = await getBooksById(selections.map((s) => s.bookId));
    const items: VoteBallotItem[] = [];
    for (const { bookId, note } of selections) {
        const book = books.get(bookId);
        if (book) items.push({ book, note });
    }
    return { votedAt: row.created_at, items };
}

/**
 * 投出選票：votes 一筆（選票）＋ vote_items 每本書一筆（item 存書籍 ID，note 存備註）。
 * 每人每個活動只能投一次，投出後不可修改；已投過回傳 "already_voted"。
 */
export async function castBallot(campaignId: string, userId: string, selections: VoteSelection[]): Promise<"ok" | "already_voted"> {
    const supabase = getSupabaseAdmin();
    const earliestOwnBallot = () =>
        supabase
            .from("votes")
            .select("id")
            .eq("vote_setting_id", campaignId)
            .eq("user_id", userId)
            .order("created_at", { ascending: true })
            .order("id", { ascending: true })
            .limit(1);

    const existing = await earliestOwnBallot();
    if (existing.error) throw new Error(existing.error.message);
    if ((existing.data ?? []).length > 0) return "already_voted";

    const inserted = await supabase.from("votes").insert({ vote_setting_id: campaignId, user_id: userId }).select("id").single();
    if (inserted.error || !inserted.data) throw new Error(inserted.error?.message ?? "Failed to create ballot");
    const voteId = (inserted.data as { id: string }).id;

    // 資料表沒有 (user_id, vote_setting_id) 唯一限制：同時送出兩次時只保留最早的那張
    const earliest = await earliestOwnBallot();
    if (earliest.error || ((earliest.data ?? []) as { id: string }[])[0]?.id !== voteId) {
        await supabase.from("votes").delete().eq("id", voteId);
        if (earliest.error) throw new Error(earliest.error.message);
        return "already_voted";
    }

    // 整張選票都沒有備註時不送 note，note 欄位尚未建立的資料庫仍可投票
    const hasNotes = selections.some((s) => s.note);
    const items = await supabase
        .from("vote_items")
        .insert(selections.map(({ bookId, note }) => (hasNotes ? { vote_id: voteId, item: bookId, note } : { vote_id: voteId, item: bookId })));
    if (items.error) {
        // 項目寫入失敗時撤回選票，避免留下一張空白票佔掉投票資格
        await supabase.from("votes").delete().eq("id", voteId);
        throw new Error(items.error.message);
    }
    return "ok";
}

/** 統計結果：各書得票數由高到低（同票依書名），同一張選票重複的書只算一次；備註不帶投票者資訊 */
export async function getVoteResults(campaignId: string): Promise<VoteResults> {
    const tally = new Map<string, { count: number; notes: string[] }>();
    let totalVoters = 0;

    for (let from = 0; ; from += PAGE_SIZE) {
        const rows = await readBallots((columns) =>
            getSupabaseAdmin()
                .from("votes")
                .select(columns)
                .eq("vote_setting_id", campaignId)
                .order("id", { ascending: true })
                .range(from, from + PAGE_SIZE - 1),
        );

        totalVoters += rows.length;
        for (const row of rows) {
            for (const { bookId, note } of ballotSelections(row)) {
                const entry = tally.get(bookId) ?? { count: 0, notes: [] };
                entry.count += 1;
                if (note) entry.notes.push(note);
                tally.set(bookId, entry);
            }
        }
        if (rows.length < PAGE_SIZE) break;
    }

    const books = await getBooksById([...tally.keys()]);
    const entries = [...tally.entries()]
        .map(([bookId, { count, notes }]) => ({ bookId, book: books.get(bookId) ?? null, count, notes }))
        .sort((a, b) => b.count - a.count || (a.book?.title ?? "").localeCompare(b.book?.title ?? "", "zh-Hant") || a.bookId.localeCompare(b.bookId));

    return { totalVoters, entries };
}
