"use client";

import { useState, type ReactNode } from "react";
import { Tooltip } from "@mantine/core";

type OverflowTooltipProps = {
    /** Tooltip 顯示的完整文字 */
    label: string;
    children: ReactNode;
    /** 要檢查是否被截斷的元素（相對於外層），預設為標了 data-truncate 的元素 */
    target?: string;
    className?: string;
};

function isOverflowing(root: HTMLElement, target: string): boolean {
    const el = root.querySelector<HTMLElement>(target) ?? root;
    // 單行 truncate 看寬度，多行 line-clamp 看高度
    return el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight;
}

/**
 * 文字被截成「…」時，hover 用 Tooltip 顯示完整文字；沒被截斷就不顯示。
 * 在滑鼠移入當下才量測，所以視窗縮放或字型載入後仍然準確。
 */
export default function OverflowTooltip({ label, children, target = "[data-truncate]", className = "inline-flex max-w-full" }: OverflowTooltipProps) {
    const [overflowing, setOverflowing] = useState(false);
    return (
        <Tooltip label={label} withArrow multiline maw={280} disabled={!overflowing}>
            <span className={className} onMouseEnter={(e) => setOverflowing(isOverflowing(e.currentTarget, target))}>
                {children}
            </span>
        </Tooltip>
    );
}
