import type { BookItem } from "@/types/home-showcase";
import Link from "next/link";
import { Image } from '@mantine/core';
import { homeFeed } from "@/lib/strings";

type FeedAsideProps = {
    tags: string[];
    books: BookItem[];
};

export default function FeedAside({ tags, books }: FeedAsideProps) {
    return (
        <div className="flex flex-col gap-4">
            {/* <div className="rounded-lg border border-[#f3d5e4] bg-white p-4 shadow-sm">
                <h3 className="mb-3 text-lg font-semibold text-[#1e1220]">熱門標籤</h3>
                <div className="flex flex-wrap gap-3">
                    {tags.map((tag) => (
                        <span
                            key={tag}
                            className="inline-flex items-center px-3 py-1 rounded-full bg-pink-50 text-pink-700 font-extrabold text-[13px] border border-[#f3d5e4]"
                        >
                            {tag}
                        </span>
                    ))}
                </div>
            </div> */}

            <div className="rounded-lg border border-[#f3d5e4] bg-white p-4 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-[#1e1220]">{homeFeed.defaultBookMeta}</h3>
                    <Link href="/worklist" className="text-pink-600 font-semibold text-sm">查看更多</Link>
                </div>

                <div className="flex flex-col gap-4">
                    {books.map((book) => (
                        <Link
                            key={book.title}
                            href={book.isbn ? `/books/${book.isbn}` : "/worklist"}
                            className="block rounded-md border border-[#f3d5e4] p-3 bg-gradient-to-r from-white to-[#fff7fb] hover:border-pink-300 transition duration-200"
                        >
                            <h4 className="m-0 text-[#1e1220] font-semibold hover:text-pink-600 transition">{book.title}</h4>
                            <div className="text-pink-600 font-semibold text-sm mt-1">{book.meta}</div>
                            <p className="text-sm text-[#6b5462] mt-2">{book.description}</p>
                        </Link>
                    ))}
                </div>
            </div>
            {/* <div className="rounded-lg border border-[#f3d5e4] bg-white p-4 shadow-sm">
                <h3 className="mb-3 text-lg font-semibold text-[#1e1220]">宣傳東東</h3>
                <div className="flex flex-wrap gap-3">
                    <Image
                    radius="md"
                    src="https://raw.githubusercontent.com/mantinedev/mantine/master/.demo/images/bg-7.png"
                    />
                </div>
            </div> */}
        </div>
    );
}
