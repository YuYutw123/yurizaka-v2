import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { VOTE_TYPE, parseVoteConfig, voteHref } from "@/lib/voteConfig";

export type SitemapEntry = { path: string; lastModified: string };

const SYSTEM_CATEGORY_NAME = "系統";

/** 已發布的文章（排除「系統」分類，那些會以 /about 等路徑呈現） */
export async function listPublishedPostEntries(): Promise<SitemapEntry[]> {
    const supabase = getSupabaseAdmin();
    const { data: sysCategory } = await supabase.from("categories").select("id").eq("name", SYSTEM_CATEGORY_NAME).maybeSingle();

    let query = supabase
        .from("articles")
        .select("slug, created_at, updated_at")
        .eq("status", "published")
        .is("deleted_at", null)
        .not("slug", "is", null);
    if (sysCategory?.id) query = query.or(`category_id.is.null,category_id.neq.${sysCategory.id}`);

    const { data, error } = await query.order("created_at", { ascending: false });
    if (error) throw new Error(error.message);

    return (data ?? [])
        .filter((row) => row.slug)
        .map((row) => ({ path: `/posts/${row.slug}`, lastModified: row.updated_at ?? row.created_at }));
}

/** 有 ISBN 的書籍頁 */
export async function listBookEntries(): Promise<SitemapEntry[]> {
    const { data, error } = await getSupabaseAdmin()
        .from("books")
        .select("isbn, updated_at")
        .is("deleted_at", null)
        .not("isbn", "is", null);
    if (error) throw new Error(error.message);

    return (data ?? [])
        .filter((row) => row.isbn)
        .map((row) => ({ path: `/books/${encodeURIComponent(row.isbn)}`, lastModified: row.updated_at }));
}

/** 投票活動頁（description 的 type 不是 vote、或設為不公開的不列入） */
export async function listVoteEntries(): Promise<SitemapEntry[]> {
    const { data, error } = await getSupabaseAdmin().from("vote_settings").select("id, description, created_at, updated_at");
    if (error) throw new Error(error.message);

    return (data ?? [])
        .filter((row) => {
            const config = parseVoteConfig(row.description);
            return config.type === VOTE_TYPE && config.isPublic;
        })
        .map((row) => ({ path: voteHref(row.id), lastModified: row.updated_at ?? row.created_at }));
}

/** 公開分享的書單（網址為 share_token 前 8 碼大寫） */
export async function listPublicBooklistEntries(): Promise<SitemapEntry[]> {
    const { data, error } = await getSupabaseAdmin()
        .from("user_book_lists")
        .select("share_token, created_at, updated_at")
        .eq("is_public", true);
    if (error) throw new Error(error.message);

    return (data ?? [])
        .filter((row) => row.share_token)
        .map((row) => ({
            path: `/booklist/${String(row.share_token).substring(0, 8).toUpperCase()}`,
            lastModified: row.updated_at ?? row.created_at,
        }));
}
