"use client";

import { useEffect, useState } from "react";
import { generateId } from "@/lib/generateId";

export interface TOCItem {
    id: string;
    text: string;
    level: number;
}

export function useTOC(content: string) {
    const [toc, setToc] = useState<TOCItem[]>([]);

    useEffect(() => {
        const container = document.querySelector(".markdown");
        if (!container) {
            setToc([]);
            return;
        }

        const headings = Array.from(container.querySelectorAll("h1, h2, h3"));
        const items = headings
            .map((heading, index) => {
                if (!heading.id) {
                    const text = heading.textContent?.trim() ?? "";
                    heading.id = generateId(text, index);
                }
                return {
                    id: heading.id,
                    text: heading.textContent?.trim() ?? "",
                    level: Number(heading.tagName.replace("H", "")),
                };
            });

        setToc(items);
    }, [content]);

    return toc;
}
