import Link from "next/link";
import { bookPath } from "@/lib/bookUrl";
import type { ReactNode } from "react";
import BookCoverPlaceholder from "@/components/ui/BookCoverPlaceholder";
import { votes as voteStr } from "@/lib/strings";
import type { VoteBook } from "@/types/vote";

type VoteBookItemProps = {
    /** 書籍已不存在時傳 null */
    book: VoteBook | null;
    /** 左側（名次等） */
    leading?: ReactNode;
    /** 右側（按鈕、票數等） */
    trailing?: ReactNode;
    /** 書名下方的額外內容（得票長條等） */
    children?: ReactNode;
    /** 書名是否連到書籍頁 */
    linked?: boolean;
    /** 取代書名顯示的標題（系列區塊顯示系列名稱）；有設定時不連到書籍頁 */
    title?: string;
};

/** 書籍頁網址（規則見 lib/bookUrl） */
export function voteBookHref(book: VoteBook): string {
    return bookPath(book) ?? "/worklist";
}

/** 投票相關列表共用的一列：封面縮圖＋書名＋作者（搜尋結果、選票、投票結果） */
export default function VoteBookItem({ book, leading, trailing, children, linked = true, title: titleOverride }: VoteBookItemProps) {
    const title = titleOverride ?? (book?.title || voteStr.unknownBook);
    return (
        <div className="flex items-center gap-3">
            {leading}
            <div className="h-14 w-10 shrink-0 overflow-hidden rounded-lg border border-brand-border bg-pink-50">
                {book?.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={book.image_url} alt={title} className="h-full w-full object-cover" loading="lazy" />
                ) : (
                    <BookCoverPlaceholder size="xs" bordered={false} />
                )}
            </div>
            <div className="min-w-0 flex-1">
                {book && linked && !titleOverride ? (
                    <Link href={voteBookHref(book)} className="line-clamp-2 break-words text-sm font-semibold text-brand-text transition hover:text-pink-600">
                        {title}
                    </Link>
                ) : (
                    <p className="line-clamp-2 break-words text-sm font-semibold text-brand-text">{title}</p>
                )}
                {book && <p className="mt-0.5 truncate text-xs text-brand-soft">{book.author || voteStr.unknownAuthor}</p>}
                {children}
            </div>
            {trailing && <div className="shrink-0">{trailing}</div>}
        </div>
    );
}
