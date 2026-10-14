import { NextResponse } from "next/server";
import { unstable_cache } from "next/cache";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { apiErrors as apiStr } from "@/lib/strings";

/**
 * 各 type 的書本數量，與書籍列表使用完全相同的查詢邏輯：
 * 從 books 出發，inner join book_types → types，以 type name 過濾。
 *
 * 為什麼不用 type_id 直接算 book_types 筆數？
 * 資料庫中可能存在重複 type name 的 types 記錄（例如匯入時產生），
 * 書籍列表是以 type name 做條件，因此計數也必須用同樣方式。
 *
 * Server-side cache 5 分鐘。
 */
const computeTypeCounts = unstable_cache(
    async (): Promise<Record<string, number>> => {
        const supabase = getSupabaseAdmin();

        // 1. 取得所有 type（id + name）
        const { data: typesData, error: typesError } = await supabase
            .from("types")
            .select("id, name");

        if (typesError) throw new Error(typesError.message);
        if (!typesData || typesData.length === 0) return {};

        // 2. 對每個 type，以 type name 過濾計算書本數（與書籍列表完全一致）
        const results = await Promise.all(
            typesData.map(async (t) => {
                const { count, error } = await supabase
                    .from("books")
                    .select("book_types!inner(types!inner(name))", {
                        count: "exact",
                        head: true,
                    })
                    .is("deleted_at", null)
                    .eq("book_types.types.name", t.name);

                if (error) {
                    console.warn(`[counts] Failed to count type "${t.name}":`, error.message);
                }

                return { id: t.id as string, count: count ?? 0 };
            })
        );

        const counts: Record<string, number> = {};
        for (const r of results) {
            counts[r.id] = r.count;
        }
        return counts;
    },
    ["book-type-counts-v2"],
    {
        revalidate: 300, // 5 分鐘 server-side cache
        tags: ["book-type-counts"],
    }
);

// GET /api/books/types/counts
export async function GET() {
    try {
        const counts = await computeTypeCounts();
        return NextResponse.json({ counts });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error("[GET /api/books/types/counts]", message);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
