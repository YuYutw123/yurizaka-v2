"use client";

import { useCallback, useEffect, useState } from "react";
import type { TypeItem } from "./types";

export function useBookTypes() {
    const [types, setTypes] = useState<TypeItem[]>([]);
    const [loading, setLoading] = useState(true);

    const refetch = useCallback(async () => {
        setLoading(true);
        try {
            const res = await fetch("/api/books/types");
            const json = await res.json();
            if (res.ok) setTypes(json.allTypes || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void refetch();
    }, [refetch]);

    return { types, setTypes, loading, refetch };
}
