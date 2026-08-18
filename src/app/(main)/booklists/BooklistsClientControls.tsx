"use client";

import { useState, useTransition, ChangeEvent, FormEvent } from "react";
import { useRouter, usePathname } from "next/navigation";
import { publicBooklists as pbStr } from "@/lib/strings";
import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

export default function BooklistsClientControls({
    initialQuery,
    initialSort,
}: {
    initialQuery: string;
    initialSort: string;
}) {
    const router = useRouter();
    const pathname = usePathname();
    const [isPending, startTransition] = useTransition();

    const [query, setQuery] = useState(initialQuery);
    const [sort, setSort] = useState(initialSort);

    const updateParams = (newQ: string, newSort: string) => {
        const params = new URLSearchParams();
        if (newQ.trim()) params.set("q", newQ.trim());
        if (newSort && newSort !== "dateDesc") params.set("sort", newSort);
        
        startTransition(() => {
            router.push(`${pathname}?${params.toString()}`);
        });
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        updateParams(query, sort);
    };

    const handleClearSearch = () => {
        setQuery("");
        updateParams("", sort);
    };

    const handleSortChange = (e: ChangeEvent<HTMLSelectElement>) => {
        const newSort = e.target.value;
        setSort(newSort);
        updateParams(query, newSort);
    };

    return (
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
            <form onSubmit={handleSearchSubmit} className="relative w-full sm:max-w-xs">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={pbStr.searchPlaceholder}
                    className="w-full rounded-full border border-[#f3d5e4] bg-white py-2 pl-10 pr-10 text-sm outline-none transition focus:border-pink-300 focus:ring-2 focus:ring-pink-100"
                />
                <SearchRoundedIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-[#a48a99]" style={{ fontSize: 18 }} />
                {query && (
                    <button
                        type="button"
                        onClick={handleClearSearch}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#a48a99] hover:text-pink-500 transition"
                    >
                        <CloseRoundedIcon style={{ fontSize: 16 }} />
                    </button>
                )}
            </form>

            <select
                value={sort}
                onChange={handleSortChange}
                disabled={isPending}
                className="w-full sm:w-auto rounded-full border border-[#f3d5e4] bg-white px-4 py-2 pr-8 text-sm outline-none transition focus:border-pink-300 focus:ring-2 focus:ring-pink-100 disabled:opacity-50 appearance-none bg-no-repeat"
                style={{
                    backgroundImage: `url('data:image/svg+xml;utf8,<svg fill="none" viewBox="0 0 24 24" stroke="%23a48a99" stroke-width="2" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"/></svg>')`,
                    backgroundPosition: 'right 0.5rem center',
                    backgroundSize: '1.2em'
                }}
            >
                <option value="dateDesc">{pbStr.sortDateDesc}</option>
                <option value="dateAsc">{pbStr.sortDateAsc}</option>
                <option value="alphaAsc">{pbStr.sortAlphaAsc}</option>
                <option value="alphaDesc">{pbStr.sortAlphaDesc}</option>
            </select>
        </div>
    );
}
