import type { FeedItem } from "@/types/home-showcase";
import Link from "next/link";

type FeedCardsGridProps = {
    items: FeedItem[];
};

export default function FeedCardsGrid({ items }: FeedCardsGridProps) {
    return (
        <ul className="list-none p-0 m-0">
            {items.map((item) => (
                <li key={item.title} className="border-b border-dashed border-[#e8d0df] py-4 last:border-b-0 last:pb-0 first:pt-0">
                    <Link
                        href={item.slug ? `/posts/${item.slug}` : "/"}
                        className="group flex items-start justify-between gap-4 rounded-md px-3 py-1 transition-colors hover:bg-[#fff8fc]"
                    >
                        <div className="min-w-0">
                            <span className="mb-2 inline-flex rounded-full bg-[#fce8f2] px-2 py-0.5 text-[12px] font-bold text-[#d63a7a]">
                                {item.category}
                            </span>
                            <h4 className="m-0 text-md font-semibold leading-snug text-[#1e1220] transition-colors group-hover:text-[#d63a7a]">
                                {item.title}
                            </h4>
                        </div>
                        <div className="shrink-0 pt-0.5 text-right text-[13px] text-[#b09aa8]">
                            {item.date}
                        </div>
                    </Link>
                </li>
            ))}
        </ul>
    );
}