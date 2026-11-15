import Link from "next/link";
import clsx from "clsx";
import type { ComponentProps, ReactNode } from "react";

export type ButtonVariant = "secondary" | "primary" | "danger" | "ghost";
export type ButtonSize = "xs" | "sm" | "md";

const BASE =
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-xl border font-semibold transition duration-200 cursor-pointer " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-300 focus-visible:ring-offset-1 " +
    "disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50";

const VARIANTS: Record<ButtonVariant, string> = {
    // 全站預設：白底、粉邊、hover 淡粉（設計基準：我的收藏頁的「回到搜尋列表」）
    secondary: "border-brand-border bg-white text-brand-muted shadow-sm hover:border-pink-300 hover:bg-pink-50 hover:text-pink-700",
    primary: "border-pink-500 bg-pink-500 text-white shadow-sm hover:border-pink-600 hover:bg-pink-600",
    danger: "border-rose-100 bg-white text-rose-600 shadow-sm hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700",
    ghost: "border-transparent bg-transparent text-brand-muted hover:bg-pink-50 hover:text-pink-700",
};

const SIZES: Record<ButtonSize, string> = {
    xs: "gap-1.5 px-3 py-1.5 text-xs",
    sm: "gap-2 px-4 py-2 text-sm",
    md: "gap-2 px-5 py-2.5 text-sm",
};

/** 讓 Link、Mantine `component` 等非 Button 元素也能套用相同外觀 */
export function buttonClass(variant: ButtonVariant = "secondary", size: ButtonSize = "xs", className?: string): string {
    return clsx(BASE, VARIANTS[variant], SIZES[size], className);
}

function Spinner() {
    return <span aria-hidden className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-70" />;
}

type CommonProps = {
    variant?: ButtonVariant;
    size?: ButtonSize;
    /** 左側圖示（建議 Tabler，size 14～16） */
    icon?: ReactNode;
    loading?: boolean;
    fullWidth?: boolean;
    children?: ReactNode;
};

type ButtonAsButton = CommonProps & Omit<ComponentProps<"button">, "children"> & { href?: undefined };
type ButtonAsLink = CommonProps & Omit<ComponentProps<typeof Link>, "children"> & { href: ComponentProps<typeof Link>["href"] };

/**
 * 全站統一按鈕。傳入 `href` 時渲染為 Next.js Link。
 * loading 時自動 disabled，避免重複送出。
 */
export default function Button(props: ButtonAsButton | ButtonAsLink) {
    const { variant = "secondary", size = "xs", icon, loading = false, fullWidth = false, className, children, ...rest } = props;
    const classes = buttonClass(variant, size, clsx(fullWidth && "w-full", className));
    const content = (
        <>
            {loading ? <Spinner /> : icon}
            {children}
        </>
    );

    if ("href" in rest && rest.href !== undefined) {
        return (
            <Link {...(rest as Omit<ButtonAsLink, keyof CommonProps>)} className={classes} aria-disabled={loading || undefined}>
                {content}
            </Link>
        );
    }

    const { type = "button", disabled, ...buttonRest } = rest as Omit<ButtonAsButton, keyof CommonProps>;
    return (
        <button {...buttonRest} type={type} disabled={disabled || loading} aria-busy={loading || undefined} className={classes}>
            {content}
        </button>
    );
}
