import clsx from "clsx";

type InputOptions = {
    size?: "xs" | "sm";
    /** 左側（或左右兩側）放了圖示時，自動留出內距，避免與 px-* 衝突 */
    icon?: "left" | "both";
    className?: string;
};

const PADDING = {
    xs: { none: "px-2.5", left: "pl-8 pr-2.5", both: "pl-8 pr-8" },
    sm: { none: "px-3", left: "pl-9 pr-3", both: "pl-9 pr-8" },
};

/** 原生 input / textarea 的統一外觀（與 Mantine 輸入框同為 12px 圓角） */
export function inputClass({ size = "sm", icon, className }: InputOptions = {}): string {
    return clsx(
        "w-full rounded-xl border border-brand-border bg-white text-brand-text shadow-sm transition",
        "placeholder:text-[#c9a8b8] focus:border-pink-300 focus:outline-none focus:ring-2 focus:ring-pink-100",
        size === "xs" ? "py-1.5 text-xs" : "py-2 text-sm",
        PADDING[size][icon ?? "none"],
        className,
    );
}
