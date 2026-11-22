import { IconUserFilled } from "@tabler/icons-react";

/** 匿名頭像的底色，依留言順序輪替（只用來區分不同留言，不代表特定使用者） */
const AVATAR_TONES = ["bg-pink-300", "bg-violet-300", "bg-rose-300", "bg-fuchsia-300", "bg-purple-300"];

/** 投票留言（列表用）：使用者輸入的純文字，保留換行 */
export function VoteNoteText({ children }: { children: string }) {
    return <p className="mt-1.5 whitespace-pre-line break-words border-l-2 border-pink-200 pl-2 text-xs leading-relaxed text-brand-muted">{children}</p>;
}

type VoteNoteBubbleProps = {
    children: string;
    /** 留言的順序，用來決定頭像顏色 */
    index: number;
    /** 最多顯示幾行，超過的以「…」截斷；不設定則完整顯示 */
    clamp?: boolean;
};

/** 投票留言（格狀檢視與展開視窗用）：匿名頭像＋對話泡泡 */
export function VoteNoteBubble({ children, index, clamp = false }: VoteNoteBubbleProps) {
    return (
        <div className="flex min-w-0 items-start gap-2">
            <span
                aria-hidden
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white ${AVATAR_TONES[index % AVATAR_TONES.length]}`}
            >
                <IconUserFilled size={14} />
            </span>
            {/* 截斷要放在沒有內距的內層：line-clamp 以內距外緣裁切，直接加在有內距的泡泡上會露出下一行的上半部 */}
            <div className="min-w-0 rounded-2xl rounded-tl-md bg-pink-50 px-3 py-2">
                <p className={`text-sm leading-relaxed text-brand-text whitespace-pre-line break-words ${clamp ? "line-clamp-3" : ""}`}>{children}</p>
            </div>
        </div>
    );
}
