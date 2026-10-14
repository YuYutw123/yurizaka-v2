import { IconBook } from "@tabler/icons-react";
import { common as commonStr } from "@/lib/strings";

type PlaceholderSize = "xs" | "sm" | "md" | "lg";

interface BookCoverPlaceholderProps {
    /** 依容器大小選擇：xs 表格縮圖、sm 小卡片、md 一般卡片、lg 詳情頁大封面 */
    size?: PlaceholderSize;
    /** 外層容器已有邊框時設為 false，避免雙重邊框 */
    bordered?: boolean;
    /** 預設為「無封面」；非書籍封面的空狀態（例如空書單）可自訂 */
    label?: string;
    className?: string;
}

const SIZE_STYLES: Record<PlaceholderSize, { icon: number; text: string; gap: string }> = {
    xs: { icon: 14, text: "text-[9px]", gap: "gap-0.5" },
    sm: { icon: 18, text: "text-[10px]", gap: "gap-1" },
    md: { icon: 24, text: "text-xs", gap: "gap-1.5" },
    lg: { icon: 40, text: "text-sm", gap: "gap-2" },
};

/** 全站統一的「無封面」佔位圖：淡粉底＋書本圖示＋「無封面」 */
export default function BookCoverPlaceholder({ size = "md", bordered = true, label, className = "" }: BookCoverPlaceholderProps) {
    const s = SIZE_STYLES[size];
    return (
        <div
            role="img"
            aria-label={label ?? commonStr.noCover}
            className={`flex h-full w-full flex-col items-center justify-center ${s.gap} bg-pink-50/60 text-[#c9a8b8] ${
                bordered ? "rounded-lg border border-pink-100" : ""
            } ${className}`}
        >
            <IconBook size={s.icon} stroke={1.5} className="shrink-0 opacity-70" />
            <span className={`${s.text} leading-none whitespace-nowrap`}>{label ?? commonStr.noCover}</span>
        </div>
    );
}
