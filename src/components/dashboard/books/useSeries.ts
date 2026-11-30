"use client";

import { useCallback, useEffect, useState } from "react";
import { dashboard as dashStr } from "@/lib/strings";
import type { SeriesStats, SeriesSummary } from "@/lib/repositories/seriesRepository";

export function useSeries() {
    const [series, setSeries] = useState<SeriesSummary[]>([]);
    const [stats, setStats] = useState<SeriesStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const refetch = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/series");
            const json = (await res.json()) as { series?: SeriesSummary[]; stats?: SeriesStats };
            if (!res.ok) throw new Error();
            setSeries(json.series ?? []);
            setStats(json.stats ?? null);
            setError("");
        } catch {
            setError(dashStr.books.seriesLoadFailed);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void refetch();
    }, [refetch]);

    return { series, stats, loading, error, refetch };
}
