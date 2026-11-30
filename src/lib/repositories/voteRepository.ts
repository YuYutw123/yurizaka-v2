import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { DeletedVoteBallots } from "@/lib/auditTargets";
import {
    MAX_VOTE_LIMIT,
    VOTE_TYPE,
    buildVoteConfig,
    buildVoteDescription,
    getVoteStatus,
    isUuid,
    isVoteShortId,
    normalizeNote,
    parseVoteSetting,
} from "@/lib/voteConfig";
import type {
    AdminVoteCampaign,
    AdminVoteNote,
    VoteBallot,
    VoteBallotItem,
    VoteBook,
    VoteBookType,
    VoteCampaign,
    VoteResults,
    VoteSelection,
    VoteSettingInput,
    VoteStatus,
} from "@/types/vote";

type SettingRow = {
    id: string;
    title: string | null;
    /** 活動說明文字（舊資料還包含設定） */
    description: string | null;
    /** 活動設定（`type=vote, voteLimit=3`）；欄位尚未建立或舊資料時沒有值 */
    config?: string | null;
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

/** 用 * 讀取：config 欄位尚未建立的資料庫也能查詢（少一個欄位而已，不會出錯） */
const SETTING_COLUMNS = "*";
const BOOK_COLUMNS = "id, title, author, isbn, image_url, series_id";
const PAGE_SIZE = 1000;
const STATUS_ORDER: Record<VoteStatus, number> = { open: 0, upcoming: 1, ended: 2 };

/** description 的 type 不是 vote 的不屬於投票活動，回傳 null */
function toCampaign(row: SettingRow, now: Date): VoteCampaign | null {
    const config = parseVoteSetting(row);
    if (config.type !== VOTE_TYPE) return null;
    return {
        id: row.id,
        title: row.title,
        text: config.text,
        voteLimit: config.voteLimit,
        startTime: row.start_time,
        endTime: row.end_time,
        status: getVoteStatus(row.start_time, row.end_time, now),
        isPublic: config.isPublic,
        bookTypeIds: config.bookTypeIds,
    };
}

/**
 * 投票活動：進行中 → 即將開始 → 已結束，同狀態依開始時間新到舊。
 * 預設只列公開的活動；includeHidden 僅供後台使用。
 */
export async function listVoteCampaigns(now: Date = new Date(), includeHidden: boolean = false): Promise<VoteCampaign[]> {
    const { data, error } = await getSupabaseAdmin()
        .from("vote_settings")
        .select(SETTING_COLUMNS)
        .order("start_time", { ascending: false, nullsFirst: false });
    if (error) throw new Error(error.message);

    return ((data ?? []) as SettingRow[])
        .map((row) => toCampaign(row, now))
        .filter((campaign): campaign is VoteCampaign => campaign !== null && (includeHidden || campaign.isPublic))
        .map((campaign, index) => ({ campaign, index }))
        .sort((a, b) => STATUS_ORDER[a.campaign.status] - STATUS_ORDER[b.campaign.status] || a.index - b.index)
        .map(({ campaign }) => campaign);
}

/** 以完整 ID 或網址上的短代碼（ID 前 8 碼）找出活動資料列 */
async function findSettingRow(ref: string): Promise<SettingRow | null> {
    const supabase = getSupabaseAdmin();
    if (isUuid(ref)) {
        const { data, error } = await supabase.from("vote_settings").select(SETTING_COLUMNS).eq("id", ref).maybeSingle();
        if (error) throw new Error(error.message);
        return (data as SettingRow | null) ?? null;
    }
    // 來自網址的值，格式不對就不查詢（否則資料庫會回型別錯誤）
    const shortId: string = ref;
    if (!isVoteShortId(shortId)) return null;

    // uuid 欄位不能用 like，改用範圍比對前 8 碼
    const prefix = shortId.toLowerCase();
    const { data, error } = await supabase
        .from("vote_settings")
        .select(SETTING_COLUMNS)
        .gte("id", `${prefix}-0000-0000-0000-000000000000`)
        .lte("id", `${prefix}-ffff-ffff-ffff-ffffffffffff`)
        .limit(2);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as SettingRow[];
    // 前 8 碼剛好相同的活動（機率極低）無法用短代碼分辨，視為找不到；完整 ID 的網址仍然可用
    return rows.length === 1 ? rows[0] : null;
}

/**
 * 取得活動，ref 可以是完整 ID 或短代碼。
 * 不公開的活動預設視為不存在；includeHidden 只在確認過是管理員時才傳 true。
 */
export async function getVoteCampaign(ref: string, now: Date = new Date(), includeHidden: boolean = false): Promise<VoteCampaign | null> {
    const row = await findSettingRow(ref);
    const campaign = row ? toCampaign(row, now) : null;
    return campaign && (includeHidden || campaign.isPublic) ? campaign : null;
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

/** 依系列 ID 取得系列名稱，以 id 為 key；查不到的系列不在結果中 */
async function getSeriesNames(ids: (string | null | undefined)[]): Promise<Map<string, string>> {
    const names = new Map<string, string>();
    const valid = [...new Set(ids.filter((id): id is string => !!id && isUuid(id)))];
    for (let i = 0; i < valid.length; i += 200) {
        const { data, error } = await getSupabaseAdmin().from("series").select("id, name").in("id", valid.slice(i, i + 200));
        if (error) throw new Error(error.message);
        for (const row of (data ?? []) as { id: string; name: string | null }[]) if (row.name?.trim()) names.set(row.id, row.name.trim());
    }
    return names;
}

/** 書籍分類清單（依前台排序）；傳入 ids 時只回傳其中存在的分類 */
export async function listBookTypes(ids?: string[]): Promise<VoteBookType[]> {
    if (ids && ids.length === 0) return [];
    let query = getSupabaseAdmin().from("types").select("id, name").order("sort_order", { ascending: true }).order("name", { ascending: true });
    if (ids) query = query.in("id", ids);
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as VoteBookType[];
}

/**
 * 這些書是否都可以投（投票前驗證）：都存在且未下架；
 * 活動有限制書籍分類（allowedTypeIds 非空）時，每本書還必須屬於其中至少一個分類。
 */
export async function areBooksVotable(bookIds: string[], allowedTypeIds: string[] = []): Promise<boolean> {
    if (bookIds.length === 0 || !bookIds.every(isUuid)) return false;
    const supabase = getSupabaseAdmin();
    const wanted = new Set(bookIds);

    const { data, error } = await supabase.from("books").select("id").in("id", bookIds).is("deleted_at", null);
    if (error) throw new Error(error.message);
    if (new Set(((data ?? []) as { id: string }[]).map((row) => row.id)).size !== wanted.size) return false;
    if (allowedTypeIds.length === 0) return true;

    const typed = await supabase.from("book_types").select("book_id").in("book_id", bookIds).in("type_id", allowedTypeIds);
    if (typed.error) throw new Error(typed.error.message);
    return new Set(((typed.data ?? []) as { book_id: string }[]).map((row) => row.book_id)).size === wanted.size;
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
    /** 每張選票投了哪些書，之後用來算各系列有多少人投過 */
    const ballots: string[][] = [];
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
            const selections = ballotSelections(row);
            ballots.push(selections.map((s) => s.bookId));
            for (const { bookId, note } of selections) {
                const entry = tally.get(bookId) ?? { count: 0, notes: [] };
                entry.count += 1;
                if (note) entry.notes.push(note);
                tally.set(bookId, entry);
            }
        }
        if (rows.length < PAGE_SIZE) break;
    }

    const books = await getBooksById([...tally.keys()]);
    const seriesNames = await getSeriesNames([...books.values()].map((b) => b.series_id));
    const entries = [...tally.entries()]
        .map(([bookId, { count, notes }]) => {
            const book = books.get(bookId) ?? null;
            const seriesId = book?.series_id ?? null;
            return { bookId, book, count, notes, seriesId, seriesName: seriesId ? (seriesNames.get(seriesId) ?? null) : null };
        })
        .sort((a, b) => b.count - a.count || (a.book?.title ?? "").localeCompare(b.book?.title ?? "", "zh-Hant") || a.bookId.localeCompare(b.bookId));

    // 系列的票數 = 投過該系列任一本書的人數（同一個人投了系列內多本只算一人）
    const seriesVoters: Record<string, number> = {};
    for (const bookIds of ballots) {
        const seriesInBallot = new Set(bookIds.map((id) => books.get(id)?.series_id).filter((id): id is string => !!id));
        for (const seriesId of seriesInBallot) seriesVoters[seriesId] = (seriesVoters[seriesId] ?? 0) + 1;
    }

    return { totalVoters, entries, seriesVoters };
}

// ── 後台管理 ─────────────────────────────────────────

/** vote_settings 的完整資料列（寫入稽核紀錄、還原時使用） */
export type VoteSettingRecord = SettingRow & { created_at: string; updated_at: string };

/** PostgREST：欄位不在資料表裡（寫入時） */
const COLUMN_NOT_IN_SCHEMA = "PGRST204";

/** 設定寫進 config、說明文字寫進 description */
function toColumns(input: VoteSettingInput) {
    return {
        title: input.title,
        description: input.text.trim() || null,
        config: buildVoteConfig(input.voteLimit, input.isPublic, input.bookTypeIds),
        start_time: input.startTime,
        end_time: input.endTime,
    };
}

/** config 欄位尚未建立的資料庫：沿用舊格式，把設定與說明文字合併寫進 description */
function toLegacyColumns(input: VoteSettingInput) {
    return {
        title: input.title,
        description: buildVoteDescription(input.voteLimit, input.text, input.isPublic, input.bookTypeIds),
        start_time: input.startTime,
        end_time: input.endTime,
    };
}

/** 寫入活動；資料庫還沒有 config 欄位時改用舊格式再寫一次 */
async function writeSetting(
    run: (columns: ReturnType<typeof toColumns> | ReturnType<typeof toLegacyColumns>) => PromiseLike<{ data: unknown; error: QueryError }>,
    input: VoteSettingInput,
): Promise<VoteSettingRecord> {
    let result = await run(toColumns(input));
    if (result.error?.code === COLUMN_NOT_IN_SCHEMA || result.error?.code === UNDEFINED_COLUMN) result = await run(toLegacyColumns(input));
    if (result.error || !result.data) throw new Error(result.error?.message ?? "Failed to save vote setting");
    return result.data as VoteSettingRecord;
}

/** 後台列表：所有投票活動與各自的投票人數 */
export async function listAdminVoteCampaigns(): Promise<AdminVoteCampaign[]> {
    const campaigns = await listVoteCampaigns(new Date(), true);
    return Promise.all(campaigns.map(async (campaign) => ({ ...campaign, voterCount: await countVoters(campaign.id) })));
}

/** 取得完整資料列；不存在或不是投票活動回傳 null */
async function getVoteSettingRecord(id: string): Promise<VoteSettingRecord | null> {
    if (!isUuid(id)) return null;
    const { data, error } = await getSupabaseAdmin().from("vote_settings").select("*").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    const record = data as VoteSettingRecord | null;
    return record && parseVoteSetting(record).type === VOTE_TYPE ? record : null;
}

export async function createVoteSetting(input: VoteSettingInput): Promise<VoteSettingRecord> {
    return writeSetting((columns) => getSupabaseAdmin().from("vote_settings").insert(columns).select("*").single(), input);
}

/** 更新活動；回傳更新前後的完整資料列，活動不存在回傳 null */
export async function updateVoteSetting(id: string, input: VoteSettingInput): Promise<{ before: VoteSettingRecord; after: VoteSettingRecord } | null> {
    const before = await getVoteSettingRecord(id);
    if (!before) return null;
    const updatedAt = new Date().toISOString();
    const after = await writeSetting(
        (columns) =>
            getSupabaseAdmin()
                .from("vote_settings")
                .update({ ...columns, updated_at: updatedAt })
                .eq("id", id)
                .select("*")
                .single(),
        input,
    );
    return { before, after };
}

/** 刪除時每批處理幾張選票：每張最多 MAX_VOTE_LIMIT 個項目，一批的項目數要低於 Supabase 單次回傳上限（1000 筆） */
const DELETE_BATCH_VOTES = Math.floor(900 / MAX_VOTE_LIMIT);

/**
 * 刪除活動，連同所有選票（votes）與選票項目（vote_items）一起刪除。
 * 被刪除的選票完整資料列會一併回傳，由呼叫端寫進稽核紀錄，還原活動時才能把選票與留言放回去。
 * 活動不存在回傳 null。
 */
export async function deleteVoteSetting(id: string): Promise<{ record: VoteSettingRecord; ballots: DeletedVoteBallots } | null> {
    const record = await getVoteSettingRecord(id);
    if (!record) return null;
    const supabase = getSupabaseAdmin();
    const ballots: DeletedVoteBallots = { votes: [], items: [] };

    // 依外鍵順序刪除：選票項目 → 選票 → 活動。分批處理，避免 in() 的網址過長；刪除前先讀出完整資料列
    for (;;) {
        const { data, error } = await supabase
            .from("votes")
            .select("*")
            .eq("vote_setting_id", id)
            .order("id", { ascending: true })
            .limit(DELETE_BATCH_VOTES);
        if (error) throw new Error(error.message);
        const votes = (data ?? []) as ({ id: string } & Record<string, unknown>)[];
        if (votes.length === 0) break;
        const voteIds = votes.map((row) => row.id);

        const items = await supabase.from("vote_items").select("*", { count: "exact" }).in("vote_id", voteIds);
        if (items.error) throw new Error(items.error.message);
        // 沒有讀到全部項目（被單次回傳筆數上限截斷）就不能刪，否則備份會不完整、之後無法完整還原
        if ((items.count ?? 0) > (items.data ?? []).length) throw new Error("Vote items backup is incomplete; aborting delete");

        const deletedItems = await supabase.from("vote_items").delete().in("vote_id", voteIds);
        if (deletedItems.error) throw new Error(deletedItems.error.message);
        const deletedVotes = await supabase.from("votes").delete().in("id", voteIds);
        if (deletedVotes.error) throw new Error(deletedVotes.error.message);

        ballots.votes.push(...votes);
        ballots.items.push(...((items.data ?? []) as Record<string, unknown>[]));
    }

    const { error } = await supabase.from("vote_settings").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return { record, ballots };
}

// ── 留言管理 ─────────────────────────────────────────

/** 活動的所有留言（不含空白），依書名排序；note 欄位尚未建立時回傳空清單 */
export async function listCampaignNotes(campaignId: string): Promise<AdminVoteNote[]> {
    if (!isUuid(campaignId)) return [];
    const found: { itemId: string; bookId: string; note: string }[] = [];

    for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await getSupabaseAdmin()
            .from("votes")
            .select("id, vote_items(id, item, note)")
            .eq("vote_setting_id", campaignId)
            .order("id", { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
        if ((error as QueryError)?.code === UNDEFINED_COLUMN) return [];
        if (error) throw new Error(error.message);

        const rows = (data ?? []) as { vote_items: { id: string; item: string | null; note: string | null }[] | null }[];
        for (const row of rows) {
            for (const item of row.vote_items ?? []) {
                const note = normalizeNote(item.note);
                if (note && item.item) found.push({ itemId: item.id, bookId: item.item, note });
            }
        }
        if (rows.length < PAGE_SIZE) break;
    }

    const books = await getBooksById(found.map((n) => n.bookId));
    return found
        .map(({ itemId, bookId, note }) => ({ itemId, book: books.get(bookId) ?? null, note }))
        .sort((a, b) => (a.book?.title ?? "").localeCompare(b.book?.title ?? "", "zh-Hant") || a.itemId.localeCompare(b.itemId));
}

/**
 * 移除一則留言：把 vote_items.note 清空，選票本身（投給哪本書）不受影響。
 * 回傳更新前後的完整資料列供稽核紀錄使用（可從系統日誌還原）；項目不存在或本來就沒有留言回傳 null。
 */
export async function removeVoteNote(itemId: string): Promise<{ before: Record<string, unknown>; after: Record<string, unknown> } | null> {
    if (!isUuid(itemId)) return null;
    const supabase = getSupabaseAdmin();
    const current = await supabase.from("vote_items").select("*").eq("id", itemId).maybeSingle();
    if (current.error) throw new Error(current.error.message);
    const before = current.data as Record<string, unknown> | null;
    if (!before || !normalizeNote(before.note)) return null;

    const updated = await supabase.from("vote_items").update({ note: null }).eq("id", itemId).select("*").single();
    if (updated.error || !updated.data) throw new Error(updated.error?.message ?? "Failed to remove note");
    return { before, after: updated.data as Record<string, unknown> };
}
