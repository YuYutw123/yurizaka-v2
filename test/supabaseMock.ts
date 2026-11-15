/**
 * 簡易的 Supabase client 替身：
 *   - `from(table)` 回傳可鏈式呼叫的 query builder，await 時依序取出該 table 預先設定的結果
 *   - 每次呼叫的方法與參數都記錄在 `queries`，方便斷言（例如 range / eq / or）
 *   - `storage.from(bucket)` 提供 list / remove / getPublicUrl
 */
export type QueryResult = { data?: unknown; error?: { message: string; code?: string } | null; count?: number | null };
export type RecordedQuery = { table: string; calls: { method: string; args: unknown[] }[] };

type StorageEntry = { name: string; id: string | null; created_at?: string | null; metadata?: { size?: number; mimetype?: string } | null };

export function createSupabaseMock(options: {
    tables?: Record<string, QueryResult[]>;
    /** prefix → 該資料夾下的項目（id 為 null 代表子資料夾） */
    storage?: Record<string, StorageEntry[]>;
    removeResult?: QueryResult;
} = {}) {
    const queues = new Map(Object.entries(options.tables ?? {}).map(([t, results]) => [t, [...results]]));
    const queries: RecordedQuery[] = [];
    const storageCalls: { method: string; args: unknown[] }[] = [];

    function from(table: string) {
        const record: RecordedQuery = { table, calls: [] };
        queries.push(record);
        const result = queues.get(table)?.shift() ?? { data: null, error: null };

        const builder: Record<string, unknown> = new Proxy(
            {},
            {
                get(_target, prop: string) {
                    if (prop === "then") {
                        return (resolve: (v: unknown) => void, reject: (e: unknown) => void) =>
                            Promise.resolve({ error: null, count: null, ...result }).then(resolve, reject);
                    }
                    return (...args: unknown[]) => {
                        record.calls.push({ method: prop, args });
                        return builder;
                    };
                },
            },
        );
        return builder;
    }

    const storage = {
        from: (bucket: string) => ({
            list: async (prefix: string, opts?: { offset?: number }) => {
                storageCalls.push({ method: "list", args: [bucket, prefix, opts] });
                // 只回傳第一頁（offset 0），模擬檔案數少於分頁大小
                const entries = (opts?.offset ?? 0) === 0 ? (options.storage?.[prefix] ?? []) : [];
                return { data: entries, error: null };
            },
            remove: async (paths: string[]) => {
                storageCalls.push({ method: "remove", args: [bucket, paths] });
                return options.removeResult ?? { data: paths.map((name) => ({ name })), error: null };
            },
            getPublicUrl: (path: string) => ({
                data: { publicUrl: `https://project.supabase.co/storage/v1/object/public/${bucket}/${path}` },
            }),
        }),
    };

    return { client: { from, storage }, queries, storageCalls };
}

/** 取出某張表第 n 次查詢中，某個方法的所有呼叫參數 */
export function callsOf(queries: RecordedQuery[], table: string, method: string, nth = 0): unknown[][] {
    const query = queries.filter((q) => q.table === table)[nth];
    return query ? query.calls.filter((c) => c.method === method).map((c) => c.args) : [];
}
