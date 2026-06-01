"use client";
import { useEffect, useState } from "react";
import TOC from "./Toc";
import { useTOC } from "@/lib/useTOC";

interface TocContainerProps {
    content: string;
}

export default function TocContainer({ content }: TocContainerProps) {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    const toc = useTOC(isMounted ? content : "");

    if (!toc?.length || !isMounted) {
        return null;
    }
    return (
        <div>
            <TOC toc={toc} />
        </div>
    );
}
