import clsx from "clsx";

/** 分段切換（例如 列表 / 網格）的外框 */
export const segmentedGroupClass = "flex shrink-0 items-center gap-1 rounded-xl border border-brand-border bg-white p-1 shadow-sm";

/** 分段切換的單一選項 */
export function segmentedItemClass(active: boolean, className?: string): string {
    return clsx(
        "flex cursor-pointer items-center justify-center rounded-lg text-xs font-semibold transition",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300",
        active ? "bg-pink-50 text-pink-600 shadow-sm" : "text-brand-soft hover:bg-pink-50/60 hover:text-pink-600",
        className,
    );
}
