"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * 量測元素寬度（ResizeObserver）。使用 callback ref，
 * 所以元素晚於元件掛載才出現（例如資料載入後才渲染）時也會開始量測。
 */
export function useWidth<T extends HTMLElement>(): [(node: T | null) => void, number] {
    const [width, setWidth] = useState(0);
    const observerRef = useRef<ResizeObserver | null>(null);

    const ref = useCallback((node: T | null) => {
        observerRef.current?.disconnect();
        observerRef.current = null;
        if (!node) return;
        setWidth(node.getBoundingClientRect().width);
        if (typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
        observer.observe(node);
        observerRef.current = observer;
    }, []);

    useEffect(() => () => observerRef.current?.disconnect(), []);

    return [ref, width];
}
