"use client";

import type { EventItem } from "@/types/home-showcase";
import Link from "next/link";

type EventsListProps = {
    events: EventItem[];
};

export default function EventsList({ events }: EventsListProps) {
    const rows = Math.ceil(events.length / 2);

    return (
        <div className="rounded-lg border border-[#f3d5e4] bg-white p-6 shadow-sm overflow-hidden w-full">
            <div className="flex items-center justify-between mb-4">
                <div>
                    <h3 className="text-xl font-semibold text-[#1e1220]">近期活動</h3>
                    <p className="mt-1 text-sm text-[#6b5462]">最新的站內活動與讀者聚會</p>
                </div>
            </div>

            {events.length > 0 ? (
                <ul className="m-0 grid list-none gap-0 p-0 grid-cols-1 md:grid-cols-2 w-full">
                    {events.map((event, index) => {
                        const rowIndex = Math.floor(index / 2);
                        const isLastRow = rowIndex === rows - 1;
                        const isLeftColumn = index % 2 === 0;

                        return (
                        <li
                            key={`${event.title}-${event.period}`}
                            className={[
                                "flex md:h-[180px] flex-col bg-white p-4 transition-colors hover:bg-[#fff8fc] w-full box-border",
                                "border-dashed border-[#e8d0df]",
                                !isLastRow ? "border-b" : "",
                                (isLastRow && index < events.length - 1) ? "border-b md:border-b-0" : "",
                                isLeftColumn ? "md:border-r" : "",
                                isLeftColumn ? "md:pr-6" : "md:pl-6",
                            ].join(" ")}
                        >
                            { (event.article_slug || event.slug) ? (
                                <Link
                                    href={event.article_slug ? `/posts/${event.article_slug}` : `/posts/${event.slug}`}
                                    className="flex h-full flex-col"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="min-w-0">
                                            <span className="mb-2 inline-flex rounded-full bg-[#fce8f2] px-2 py-0.5 text-[12px] font-bold text-[#d63a7a]">
                                                活動
                                            </span>
                                            <h4 className="m-0 text-md font-semibold leading-snug text-[#1e1220] transition-colors">
                                                {event.title}
                                            </h4>
                                            <div className="mt-1 text-sm font-semibold text-pink-600">
                                                {event.period}
                                            </div>
                                        </div>
                                    </div>
                                    <p className="mt-3 flex-1 overflow-hidden truncate text-sm leading-6 text-[#6b5462]">
                                        {event.description}
                                    </p>
                                </Link>
                            ) : (
                                <>
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="min-w-0">
                                            <span className="mb-2 inline-flex rounded-full bg-[#fce8f2] px-2 py-0.5 text-[12px] font-bold text-[#d63a7a]">
                                                活動
                                            </span>
                                            <h4 className="m-0 text-md font-semibold leading-snug text-[#1e1220] transition-colors">
                                                {event.title}
                                            </h4>
                                            <div className="mt-1 text-sm font-semibold text-pink-600">
                                                {event.period}
                                            </div>
                                        </div>
                                    </div>
                                    <p className="mt-3 flex-1 overflow-hidden truncate text-sm leading-6 text-[#6b5462]">
                                        {event.description}
                                    </p>
                                </>
                            )}
                        </li>
                        );
                    })}
                </ul>
            ) : (
                <p className="text-sm text-[#6b5462]">目前沒有活動資訊。</p>
            )}
        </div>
    );
}