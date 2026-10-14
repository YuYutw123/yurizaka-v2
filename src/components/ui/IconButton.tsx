import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

type IconButtonTone = "secondary" | "danger" | "active" | "ghost";
type IconButtonSize = "xs" | "sm" | "md";

const TONES: Record<IconButtonTone, string> = {
    secondary: "border-brand-border bg-white text-brand-soft shadow-sm hover:border-pink-300 hover:bg-pink-50 hover:text-pink-600",
    danger: "border-brand-border bg-white text-brand-soft shadow-sm hover:border-rose-300 hover:bg-rose-50 hover:text-rose-500",
    active: "border-pink-300 bg-pink-50 text-pink-600 shadow-sm hover:border-pink-400",
    // 無邊框：卡片右上角的「⋯」選單等
    ghost: "border-transparent bg-transparent text-brand-soft hover:bg-pink-50 hover:text-pink-600",
};

const SIZES: Record<IconButtonSize, string> = {
    xs: "h-6 w-6",
    sm: "h-8 w-8",
    md: "h-10 w-10",
};

type IconButtonProps = Omit<ComponentProps<"button">, "children"> & {
    /** 必填：圖示按鈕沒有文字，需提供給輔助技術與 tooltip */
    label: string;
    tone?: IconButtonTone;
    size?: IconButtonSize;
    loading?: boolean;
    children: ReactNode;
};

/** 圓形圖示按鈕（收藏、管理書單、刪除等），與 Button 同一套配色 */
export default function IconButton({ label, tone = "secondary", size = "sm", loading = false, className, children, disabled, type = "button", ...rest }: IconButtonProps) {
    return (
        <button
            {...rest}
            type={type}
            aria-label={label}
            title={rest.title ?? label}
            disabled={disabled || loading}
            aria-busy={loading || undefined}
            className={clsx(
                "inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border transition duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 disabled:pointer-events-none disabled:opacity-50",
                TONES[tone],
                SIZES[size],
                className,
            )}
        >
            {loading ? <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-pink-200 border-t-pink-500" /> : children}
        </button>
    );
}
