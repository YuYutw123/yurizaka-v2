import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { isUuid } from "@/lib/voteConfig";

const PAGE_SIZE = 1000;
/** 一次最多可歸類的書籍數量 */
export const MAX_ASSIGN_BOOKS = 200;
export const MAX_SERIES_NAME_LENGTH = 100;

export type SeriesSummary = { id: string; name: string; bookCount: number };

export type SeriesBook = {
    id: string;
    title: string | null;
    isbn: string | null;
    image_url: string | null;
    series_comment: string | null;
};

/** 書籍歸類前後的系列欄位（寫入稽核紀錄、還原時使用） */
export type BookSeriesFields = { series_id: string | null; series_name: string | null };
export type BookSeriesChange = { bookId: string; before: BookSeriesFields; after: BookSeriesFields };

export type SeriesRow = { id: string; name: string | null };

/** 系列名稱：去頭尾空白、壓縮連續空白；空白或過長回傳 null */
export function normalizeSeriesName(value: unknown): string | null {
    if (typeof value !== "string") return null;
    const name = value.replace(/\s+/g, " ").trim();
    return name && name.length <= MAX_SERIES_NAME_LENGTH ? name : null;
}

/** 所有系列與各自的書籍數量（不含已刪除的書），依名稱排序 */
export async function listSeries(): Promise<SeriesSummary[]> {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from("series").select("id, name").order("name", { ascending: true });
    if (error) throw new Error(error.message);

    const counts = new Map<string, number>();
    for (let from = 0; ; from += PAGE_SIZE) {
        const page = await supabase
            .from("books")
            .select("series_id")
            .is("deleted_at", null)
            .not("series_id", "is", null)
            .order("id", { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
        if (page.error) throw new Error(page.error.message);
        const rows = (page.data ?? []) as { series_id: string }[];
        for (const { series_id } of rows) counts.set(series_id, (counts.get(series_id) ?? 0) + 1);
        if (rows.length < PAGE_SIZE) break;
    }

    return ((data ?? []) as SeriesRow[])
        .filter((row): row is { id: string; name: string } => !!row.name)
        .map((row) => ({ id: row.id, name: row.name, bookCount: counts.get(row.id) ?? 0 }));
}

/** 以名稱找系列，不分大小寫（ilike 的萬用字元 % _ \\ 先跳脫，名稱只能整串比對） */
/** 所有書籍（不含已刪除）的數量 */
export async function countBooks(): Promise<number> {
    const { count, error } = await getSupabaseAdmin().from("books").select("id", { count: "exact", head: true }).is("deleted_at", null);
    if (error) throw new Error(error.message);
    return count ?? 0;
}

/** 系列書量統計（由系列清單與書籍總數算出） */
export type SeriesStats = {
    seriesCount: number;
    /** 已歸入任一系列的書 */
    groupedBooks: number;
    /** 沒有系列的書 */
    ungroupedBooks: number;
    /** 還沒有任何書的系列 */
    emptySeries: number;
    /** 書最多的系列；沒有系列時為 null */
    largest: SeriesSummary | null;
};

export function computeSeriesStats(series: SeriesSummary[], totalBooks: number): SeriesStats {
    const groupedBooks = series.reduce((sum, s) => sum + s.bookCount, 0);
    const largest = series.reduce<SeriesSummary | null>((top, s) => (s.bookCount > (top?.bookCount ?? 0) ? s : top), null);
    return {
        seriesCount: series.length,
        groupedBooks,
        ungroupedBooks: Math.max(0, totalBooks - groupedBooks),
        emptySeries: series.filter((s) => s.bookCount === 0).length,
        largest,
    };
}

async function findByName(name: string): Promise<SeriesRow | null> {
    const pattern = name.replace(/[\\%_]/g, (c) => `\\${c}`);
    const { data, error } = await getSupabaseAdmin().from("series").select("id, name").ilike("name", pattern).limit(1);
    if (error) throw new Error(error.message);
    return ((data ?? []) as SeriesRow[])[0] ?? null;
}

/** 新增系列；名稱已存在回傳 "exists" */
export async function createSeries(name: string): Promise<SeriesRow | "exists"> {
    if (await findByName(name)) return "exists";
    const { data, error } = await getSupabaseAdmin().from("series").insert({ name }).select("id, name").single();
    if (error || !data) throw new Error(error?.message ?? "Failed to create series");
    return data as SeriesRow;
}

/** 書籍儲存時用：依名稱找系列（不分大小寫），沒有就建立；回傳系列的 id 與正式名稱 */
export async function ensureSeries(name: string): Promise<{ id: string; name: string } | null> {
    const existing = (await findByName(name)) ?? (await createSeries(name));
    return existing === "exists" || !existing.name ? null : { id: existing.id, name: existing.name };
}

export async function getSeries(id: string): Promise<SeriesRow | null> {
    if (!isUuid(id)) return null;
    const { data, error } = await getSupabaseAdmin().from("series").select("id, name").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as SeriesRow | null) ?? null;
}

/** 改名：系列內書籍的 series_name 一併更新；找不到回傳 null、名稱被其他系列使用回傳 "exists" */
export async function renameSeries(id: string, name: string): Promise<{ before: SeriesRow; after: SeriesRow } | null | "exists"> {
    const before = await getSeries(id);
    if (!before) return null;
    const duplicate = await findByName(name);
    if (duplicate && duplicate.id !== id) return "exists";

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from("series").update({ name }).eq("id", id).select("id, name").single();
    if (error || !data) throw new Error(error?.message ?? "Failed to rename series");
    const books = await supabase.from("books").update({ series_name: name }).eq("series_id", id);
    if (books.error) throw new Error(books.error.message);
    return { before, after: data as SeriesRow };
}

/** 系列內的書（不含已刪除），依備註（集數）與書名排序 */
export async function listSeriesBooks(seriesId: string): Promise<SeriesBook[]> {
    if (!isUuid(seriesId)) return [];
    const { data, error } = await getSupabaseAdmin()
        .from("books")
        .select("id, title, isbn, image_url, series_comment")
        .eq("series_id", seriesId)
        .is("deleted_at", null)
        .order("series_comment", { ascending: true, nullsFirst: false })
        .order("title", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as SeriesBook[];
}

/** 把書歸入系列（seriesId 為 null 代表移出系列）；回傳每本書的前後狀態供稽核紀錄使用 */
export async function setBooksSeries(seriesId: string | null, bookIds: string[]): Promise<BookSeriesChange[]> {
    const ids = [...new Set(bookIds.filter(isUuid))];
    if (ids.length === 0) return [];
    const supabase = getSupabaseAdmin();

    let after: BookSeriesFields = { series_id: null, series_name: null };
    if (seriesId) {
        const series = await getSeries(seriesId);
        if (!series?.name) throw new Error("Series not found");
        after = { series_id: series.id, series_name: series.name };
    }

    const current = await supabase.from("books").select("id, series_id, series_name").in("id", ids);
    if (current.error) throw new Error(current.error.message);
    const changes = ((current.data ?? []) as (BookSeriesFields & { id: string })[])
        .filter((row) => row.series_id !== after.series_id || row.series_name !== after.series_name)
        .map((row) => ({ bookId: row.id, before: { series_id: row.series_id, series_name: row.series_name }, after }));
    if (changes.length === 0) return [];

    const { error } = await supabase.from("books").update(after).in("id", changes.map((c) => c.bookId));
    if (error) throw new Error(error.message);
    return changes;
}

/** 刪除系列：書籍留著，只是不再屬於任何系列；回傳被移出的書的前後狀態與被刪除的系列資料 */
export async function deleteSeries(id: string): Promise<{ row: SeriesRow; changes: BookSeriesChange[] } | null> {
    const row = await getSeries(id);
    if (!row) return null;
    const supabase = getSupabaseAdmin();

    const members = await supabase.from("books").select("id").eq("series_id", id);
    if (members.error) throw new Error(members.error.message);
    const changes = await setBooksSeries(null, ((members.data ?? []) as { id: string }[]).map((b) => b.id));

    const { error } = await supabase.from("series").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return { row, changes };
}
