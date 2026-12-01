import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

const PAGE_SIZE = 1000;

export type PublisherCount = { name: string; count: number };

/** 出版社名稱：去頭尾空白、壓縮連續空白；空白回傳 null */
function normalizePublisher(value: unknown): string | null {
    if (typeof value !== "string") return null;
    return value.replace(/\s+/g, " ").trim() || null;
}

/** 把出版社欄位整理成「名稱＋出現次數」，次數多的排前面，同次數依名稱排序 */
export function countPublishers(values: unknown[]): PublisherCount[] {
    const counts = new Map<string, number>();
    for (const value of values) {
        const name = normalizePublisher(value);
        if (name) counts.set(name, (counts.get(name) ?? 0) + 1);
    }
    return [...counts.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "zh-Hant"));
}

/** 目前書籍（不含已刪除）用過的所有出版社與各自的書籍數量，書最多的排最前面 */
export async function listPublishers(): Promise<PublisherCount[]> {
    const values: unknown[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
        const { data, error } = await getSupabaseAdmin()
            .from("books")
            .select("publisher")
            .is("deleted_at", null)
            .not("publisher", "is", null)
            .order("id", { ascending: true })
            .range(from, from + PAGE_SIZE - 1);
        if (error) throw new Error(error.message);
        const rows = (data ?? []) as { publisher: string | null }[];
        values.push(...rows.map((row) => row.publisher));
        if (rows.length < PAGE_SIZE) break;
    }
    return countPublishers(values);
}
