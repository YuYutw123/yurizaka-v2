/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { requireAuth } from "@/server/requireAuth";
import { syncBookTypes } from "@/lib/typesHelper";
import { writeAuditLog } from "@/lib/auditLogger";
import { apiErrors as apiStr } from "@/lib/strings";
import { parsePage } from "@/lib/pagination";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 100;
const MAX_TYPE_IDS = 50;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** PostgREST：offset 超過資料筆數 */
const RANGE_NOT_SATISFIABLE = "PGRST103";

export async function GET(request: Request) {
    try {
        const url = new URL(request.url);
        const type = url.searchParams.get("type") ?? undefined;
        const search = url.searchParams.get("search") ?? undefined;
        const sort = url.searchParams.get("sort") ?? undefined;
        const pageParam = url.searchParams.get("page");
        const limitParam = url.searchParams.get("limit");

        // 公開 API：頁碼與筆數一律驗證成合法整數，並限制單次最多 MAX_LIMIT 筆
        const page = parsePage(pageParam);
        const limitValue = limitParam && /^\d{1,4}$/.test(limitParam) ? Number(limitParam) : DEFAULT_LIMIT;
        const limit = Math.min(Math.max(1, limitValue), MAX_LIMIT);

        const supabase = getSupabaseAdmin();

        const selectStr = "id, isbn, title, author, publisher, edition, publish_date, image_url, status, comment, book_types(types(id, name))";

        // typeIds：以逗號分隔的分類 ID，只列出屬於其中任一分類的書（只接受 uuid，其餘忽略）
        const typeIds = (url.searchParams.get("typeIds") ?? "").split(",").filter((id) => UUID_PATTERN.test(id)).slice(0, MAX_TYPE_IDS);

        const columns =
            type || typeIds.length > 0
                ? "id, isbn, title, author, publisher, edition, publish_date, image_url, status, comment, book_types!inner(types!inner(id, name))"
                : selectStr;
        const cleanSearch = search?.replace(/[(),]/g, " ").trim();

        // 篩選條件（列表查詢與「超出範圍時只查總數」共用）
        const buildQuery = (head: boolean) => {
            let query = supabase.from("books").select(columns, { count: "exact", head }).is("deleted_at", null);
            if (type) query = query.eq("book_types.types.name", type);
            if (typeIds.length > 0) query = query.in("book_types.type_id", typeIds);
            if (cleanSearch) {
                query = query.or(`title.ilike.%${cleanSearch}%,author.ilike.%${cleanSearch}%,publisher.ilike.%${cleanSearch}%,edition.ilike.%${cleanSearch}%,isbn.ilike.%${cleanSearch}%`);
            }
            return query;
        };

        let q = buildQuery(false);

        // Apply sorting with id tie-breaker for stable pagination
        switch (sort) {
            case "title-asc":
                q = q.order("title", { ascending: true }).order("id", { ascending: true });
                break;
            case "title-desc":
                q = q.order("title", { ascending: false }).order("id", { ascending: false });
                break;
            case "author-asc":
                q = q.order("author", { ascending: true }).order("id", { ascending: true });
                break;
            case "author-desc":
                q = q.order("author", { ascending: false }).order("id", { ascending: false });
                break;
            case "publisher-asc":
                q = q.order("publisher", { ascending: true }).order("id", { ascending: true });
                break;
            case "publisher-desc":
                q = q.order("publisher", { ascending: false }).order("id", { ascending: false });
                break;
            case "publish-date-asc":
                q = q.order("publish_date", { ascending: true, nullsFirst: false }).order("id", { ascending: true });
                break;
            case "publish-date-desc":
                q = q.order("publish_date", { ascending: false, nullsFirst: false }).order("id", { ascending: false });
                break;
            case "relevance":
            default:
                q = q.order("created_at", { ascending: false }).order("id", { ascending: false });
                break;
        }

        // Add range for pagination
        const from = (page - 1) * limit;
        const to = from + limit - 1;
        q = q.range(from, to);

        const { data, error, count } = await q;
        if (error?.code === RANGE_NOT_SATISFIABLE) {
            // 頁碼超過範圍（例如網址被改成 ?page=999）：回傳空清單與實際總數，讓前端跳回最後一頁
            const { count: totalCount, error: countError } = await buildQuery(true);
            if (!countError) return NextResponse.json({ books: [], total: totalCount ?? 0, page, limit });
        }
        if (error) {
            console.error("Failed to load books:", error);
            console.error(error.message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        const formattedData = (data as any[])?.map(book => ({
            ...book,
            isbn: book.isbn || (book.id ? book.id.substring(0, 8).toUpperCase() : null),
            types: book.book_types?.map((bt: any) => bt.types).filter(Boolean) || [],
            book_types: undefined
        }));

        return NextResponse.json({
            books: formattedData ?? [],
            total: count ?? 0,
            page,
            limit
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const user = await requireAuth();
        if (!user || (user.role !== "admin" && user.role !== "editor")) {
            return NextResponse.json({ message: apiStr.forbidden }, { status: 403 });
        }

        const payload = await request.json();

        // Extract types string array
        const types = Array.isArray(payload.types) ? payload.types : [];

        // Handle series relation
        let series_id = null;
        if (payload.series_name?.trim()) {
            const seriesName = payload.series_name.trim();
            const supabase = getSupabaseAdmin();
            const { data: existingSeries } = await supabase
                .from("series")
                .select("id")
                .eq("name", seriesName)
                .single();

            if (existingSeries) {
                series_id = existingSeries.id;
            } else {
                const { data: newSeries } = await supabase
                    .from("series")
                    .insert({ name: seriesName })
                    .select("id")
                    .single();
                if (newSeries) {
                    series_id = newSeries.id;
                }
            }
        }

        // [Security] Whitelist allowed fields to prevent mass assignment.
        // Only explicitly listed fields are written to the DB.
        const bookData = {
            title: payload.title ?? null,
            author: payload.author ?? null,
            publisher: payload.publisher ?? null,
            isbn: payload.isbn?.trim() || null,
            image_url: payload.image_url ?? null,
            description: payload.description ?? null,
            comment: payload.comment ?? null,
            publish_date: payload.publish_date ?? null,
            publish_place: payload.publish_place ?? null,
            language: payload.language ?? null,
            edition: payload.edition ?? null,
            binding: payload.binding ?? null,
            rating: payload.rating ?? null,
            status: payload.status ?? "draft",
            alt_titles: payload.alt_titles ?? null,
            series_name: payload.series_name ?? null,
            series_comment: payload.series_comment ?? null,
            series_id: series_id,
        };

        const supabase = getSupabaseAdmin();
        const { data, error } = await supabase
            .from("books")
            .insert(bookData)
            .select()
            .single();

        if (error) {
            console.error(error.message);
            if (error.code === '23505') {
                return NextResponse.json({ error: apiStr.isbnExists }, { status: 409 });
            }
            return NextResponse.json({ error: apiStr.internal }, { status: 500 });
        }

        if (data) {
            await syncBookTypes(supabase, data.id, types);
            await writeAuditLog(user.id, 'CREATE', 'books', data.id, null, data);
        }

        return NextResponse.json(data, { status: 201 });
    } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        console.error(message);
        return NextResponse.json({ error: apiStr.internal }, { status: 500 });
    }
}
