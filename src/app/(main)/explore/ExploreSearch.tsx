"use client";

import { useState, useEffect, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TextInput, Loader } from "@mantine/core";
import { IconSearch, IconX } from "@tabler/icons-react";
import { explore as expStr } from "@/lib/strings";
import { rememberSearchUrl } from "@/lib/lastSearch";

export default function ExploreSearch() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const currentQuery = searchParams.get("q") || "";
    const [query, setQuery] = useState(currentQuery);
    const [isPending, startTransition] = useTransition();

    useEffect(() => {
        setQuery(currentQuery);
    }, [currentQuery]);

    // 記住目前的搜尋結果網址，讓「我的收藏」可以回到這裡
    const paramsString = searchParams.toString();
    useEffect(() => {
        rememberSearchUrl(paramsString ? `/explore?${paramsString}` : "/explore");
    }, [paramsString]);

    function handleSearch(val: string) {
        const trimmed = val.trim();
        const params = new URLSearchParams(window.location.search);
        if (trimmed) {
            params.set("q", trimmed);
        } else {
            params.delete("q");
        }

        startTransition(() => {
            router.push(`/explore?${params.toString()}`);
        });
    }

    return (
        <div className="w-full max-w-xl mx-auto mb-8 relative">
            <TextInput
                leftSection={
                    isPending ? (
                        <Loader size={16} color="pink" />
                    ) : (
                        <IconSearch size={18} className="text-pink-400" />
                    )
                }
                rightSection={
                    query && (
                        <button
                            onClick={() => {
                                setQuery("");
                                handleSearch("");
                            }}
                            className="text-[#6b5462] hover:text-pink-600 transition flex items-center justify-center p-1 rounded-full hover:bg-pink-50"
                            aria-label={expStr.clearSearch}
                        >
                            <IconX size={16} />
                        </button>
                    )
                }
                placeholder={expStr.searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.currentTarget.value)}
                onKeyDown={(e) => {
                    if (e.key === "Enter") {
                        handleSearch(query);
                    }
                }}
                className="w-full text-brand-text"
                radius="xl"
                size="md"
            />
        </div>
    );
}
