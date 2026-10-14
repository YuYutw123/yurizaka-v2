"use client";

import { IconSearch, IconX } from "@tabler/icons-react";
import { bookmarks as bmStr } from "@/lib/strings";

type BookmarkFilterProps = {
    query: string;
    resultCount: number;
    onChange: (query: string) => void;
};

export default function BookmarkFilter({ query, resultCount, onChange }: BookmarkFilterProps) {
    return (
        <div className="mb-4 flex items-center gap-2">
            <div className="relative flex-1">
                <IconSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#c9a8b8] pointer-events-none" />
                <input
                    type="text"
                    value={query}
                    onChange={(e) => onChange(e.target.value)}
                    placeholder={bmStr.searchPlaceholder}
                    className="w-full rounded-xl border border-brand-border bg-white pl-9 pr-8 py-2 text-sm text-brand-text placeholder:text-[#c9a8b8] focus:outline-none focus:ring-1 focus:ring-pink-300 shadow-sm"
                />
                {query && (
                    <button
                        onClick={() => onChange("")}
                        aria-label={bmStr.clearSearch}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c9a8b8] hover:text-pink-500 transition"
                    >
                        <IconX size={14} />
                    </button>
                )}
            </div>
            {query && <span className="text-xs text-brand-soft whitespace-nowrap shrink-0">{bmStr.searchResults(resultCount)}</span>}
        </div>
    );
}
