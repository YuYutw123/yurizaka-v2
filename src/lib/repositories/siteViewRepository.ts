import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { SITE_VIEWS_BASE } from "@/lib/siteStats";

/**
 * 網站瀏覽人次存在 views 表：article_id 為 null 的列代表一次「網站造訪」
 * （有 article_id 的列是單篇文章的點閱，不計入）。
 */

/** 網站瀏覽人次＝起始值＋已記錄的造訪數 */
export async function getSiteViewTotal(): Promise<number> {
    const { count, error } = await getSupabaseAdmin().from("views").select("id", { count: "exact", head: true }).is("article_id", null);
    if (error) throw new Error(error.message);
    return SITE_VIEWS_BASE + (count ?? 0);
}

/** 記錄一次網站造訪（不記錄訪客身分） */
export async function recordSiteView(): Promise<void> {
    const { error } = await getSupabaseAdmin().from("views").insert({ article_id: null, user_id: null });
    if (error) throw new Error(error.message);
}
