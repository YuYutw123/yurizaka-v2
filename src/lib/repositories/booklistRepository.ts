import { getSupabaseAdmin } from "@/lib/supabaseAdmin";

export type BooklistPreview = {
    /** 前幾本有封面的書的封面網址 */
    coverImages: string[];
    bookCount: number;
};

type ListItemRow = {
    list_id: string;
    user_books: { books: { image_url: string | null } | null } | null;
};

/**
 * 取得多個書單的封面預覽與書籍數量。
 * 依各書單分別計算，不能對整批查詢下 limit，否則書多的書單會把其他書單的資料擠掉。
 */
export async function getBooklistPreviews(listIds: string[], maxCovers = 3): Promise<Record<string, BooklistPreview>> {
    const previews: Record<string, BooklistPreview> = {};
    for (const id of listIds) previews[id] = { coverImages: [], bookCount: 0 };
    if (listIds.length === 0) return previews;

    const { data, error } = await getSupabaseAdmin()
        .from("user_book_list_items")
        .select("list_id, user_books(books(image_url))")
        .in("list_id", listIds);

    if (error) {
        console.error("Failed to load booklist previews:", error.message);
        return previews;
    }

    for (const row of (data ?? []) as unknown as ListItemRow[]) {
        const preview = previews[row.list_id];
        if (!preview) continue;
        preview.bookCount += 1;
        const img = row.user_books?.books?.image_url;
        if (img && preview.coverImages.length < maxCovers) preview.coverImages.push(img);
    }

    return previews;
}
