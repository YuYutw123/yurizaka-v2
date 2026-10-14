import "server-only";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import type { UserRole } from "@/types/user";

const ARTICLE_EDITOR_ROLES: UserRole[] = ["admin", "editor", "author", "writer"];

/**
 * 是否可以管理（上傳 / 列出 / 刪除）某篇文章資料夾內的圖片。
 * writer 只能管理自己的文章；文章尚未建立（新文章預先產生的 id）時視為可管理。
 */
export async function canManageArticleImages(user: { id: string; role: UserRole }, articleId: string): Promise<boolean> {
    if (!ARTICLE_EDITOR_ROLES.includes(user.role)) return false;
    if (user.role !== "writer") return true;

    const { data } = await getSupabaseAdmin().from("articles").select("author_id").eq("id", articleId).maybeSingle();
    return !data || data.author_id === user.id;
}
