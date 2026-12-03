import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export type UserDailyPoint = {
    /** 日期，格式 YYYY-MM-DD（台灣時間） */
    date: string;
    /** 當天新增註冊數 */
    added: number;
};

/** 圖表最多可看的天數（一年） */
export const USER_GROWTH_DAYS = 365;

const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

function dayKey(date: Date): string {
    return new Date(date.getTime() + TAIPEI_OFFSET_MS).toISOString().slice(0, 10);
}

/** 總註冊人數（不含已刪除帳號）、最近一年每天的新增數，以及一年前就已存在的人數 */
export async function getUserGrowth(): Promise<{ total: number; baseline: number; daily: UserDailyPoint[] }> {
    const { data, error } = await getSupabaseAdmin().from("users").select("created_at").is("deleted_at", null).limit(100000);
    if (error) throw new Error(error.message);

    const perDay = new Map<string, number>();
    for (const row of data ?? []) {
        const key = dayKey(new Date(row.created_at));
        perDay.set(key, (perDay.get(key) ?? 0) + 1);
    }

    const daily: UserDailyPoint[] = [];
    for (let i = USER_GROWTH_DAYS - 1; i >= 0; i--) {
        const date = dayKey(new Date(Date.now() - i * 24 * 60 * 60 * 1000));
        daily.push({ date, added: perDay.get(date) ?? 0 });
    }

    const firstDay = daily[0].date;
    const baseline = [...perDay.entries()].filter(([key]) => key < firstDay).reduce((sum, [, n]) => sum + n, 0);

    return { total: data?.length ?? 0, baseline, daily };
}
