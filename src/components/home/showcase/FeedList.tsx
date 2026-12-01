import Link from "next/link";
import type { FeedItem } from "@/types/home-showcase";

type FeedListProps = {
    items: FeedItem[];
};

export default function FeedList({ items }: FeedListProps) {
    return (
        <ul className="m-0 list-none p-0">
            {items.map((item) => (
                <li
                    key={item.slug ?? `${item.title}-${item.date}`}
                    className="border-b border-dashed border-[#e8d0df] py-3 first:pt-0 sm:py-4 last:border-b-0 last:pb-0"
                >
                    <Link
                        href={item.slug ? `/posts/${item.slug}` : "/"}
                        className="group flex items-start justify-between gap-3 rounded-md px-1 py-1 sm:gap-4 sm:px-3 transition-colors hover:bg-[#fff8fc]"
                    >
                        <div className="min-w-0">
                            <span className="mb-2 inline-flex rounded-full bg-[#fce8f2] px-2 py-0.5 text-[12px] font-bold text-[#d63a7a]">
                                {item.category}
                            </span>
                            <h4 className="m-0 text-[15px] font-semibold sm:text-base leading-snug text-[#1e1220] transition-colors group-hover:text-[#d63a7a]">
                                {item.title}
                            </h4>
                        </div>
                        <time className="shrink-0 pt-0.5 text-right text-xs sm:text-[13px] text-[#b09aa8]">{item.date}</time>
                    </Link>
                </li>
            ))}
        </ul>
    );
}
