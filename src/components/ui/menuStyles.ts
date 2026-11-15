import clsx from "clsx";

/** 自製下拉選單外框（與 Mantine Menu / Popover 相同的 12px 圓角） */
export const menuPanelClass = "z-30 overflow-hidden rounded-xl border border-brand-border bg-white py-1 shadow-lg";

/** 下拉選單項目 */
export function menuItemClass(tone: "default" | "danger" = "default", className?: string): string {
    return clsx(
        "flex w-full cursor-pointer items-center gap-2 px-3 py-2 text-left text-xs font-medium transition",
        tone === "danger" ? "text-rose-600 hover:bg-rose-50" : "text-brand-text hover:bg-pink-50 hover:text-pink-700",
        className,
    );
}
