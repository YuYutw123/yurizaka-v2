import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

export type ChipTone = "pink" | "neutral" | "success" | "danger";

const TONES: Record<ChipTone, string> = {
    pink: "border-pink-100 bg-pink-50 text-pink-700",
    neutral: "border-brand-border bg-white text-brand-muted",
    success: "border-green-100 bg-green-50 text-green-700",
    danger: "border-rose-100 bg-rose-50 text-rose-700",
};

const CHIP_BASE = "inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full border font-semibold";
const CHIP_SIZES = { xs: "px-2 py-0.5 text-[10px]", sm: "px-3 py-1 text-xs" } as const;

type ChipProps = {
    tone?: ChipTone;
    size?: keyof typeof CHIP_SIZES;
    icon?: ReactNode;
    className?: string;
    children: ReactNode;
    title?: string;
};

/** 膠囊形標籤：數量（「共 N 本」）、狀態（公開 / 私人）、分類等（設計基準：我的收藏頁的「共 N 本」） */
export default function Chip({ tone = "pink", size = "sm", icon, className, children, title }: ChipProps) {
    return (
        <span title={title} className={clsx(CHIP_BASE, TONES[tone], CHIP_SIZES[size], className)}>
            {icon}
            {children}
        </span>
    );
}

type ToggleChipProps = Omit<ComponentProps<"button">, "children"> & {
    active: boolean;
    size?: keyof typeof CHIP_SIZES;
    children: ReactNode;
};

/** 可切換的膠囊按鈕（篩選、書單切換、分類 tab） */
export function ToggleChip({ active, size = "sm", className, children, type = "button", ...rest }: ToggleChipProps) {
    return (
        <button
            {...rest}
            type={type}
            aria-pressed={active}
            className={clsx(
                CHIP_BASE,
                CHIP_SIZES[size],
                "cursor-pointer transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 disabled:opacity-50",
                active
                    ? "border-pink-500 bg-pink-500 text-white shadow-sm"
                    : "border-brand-border bg-white text-brand-muted hover:border-pink-300 hover:bg-pink-50 hover:text-pink-700",
                className,
            )}
        >
            {children}
        </button>
    );
}
