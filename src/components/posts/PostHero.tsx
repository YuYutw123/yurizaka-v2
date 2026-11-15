"use client";

import { posts as postsStr } from "@/lib/strings";
import { useEffect, useState } from "react";

type HeroProps = {
    imageUrl?: string;
    title?: string;
    date?: string;
    category?: string;
    tags?: string[];
};

export default function PostHero({ imageUrl, title, date, category, tags }: HeroProps) {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const id = requestAnimationFrame(() => setIsVisible(true));
        return () => cancelAnimationFrame(id);
    }, []);

    if (!imageUrl) return null;

    return (
        <section
            aria-hidden="true"
            className={`pointer-events-none absolute top-0 z-0 h-[250px] md:h-[40vh] w-full overflow-hidden transition-opacity duration-700 ease-out ${isVisible ? "opacity-100" : "opacity-0"
                }`}
        >
            <div className="relative h-full w-full flex justify-center items-center bg-slate-800">
                <img
                    src={imageUrl}
                    alt="Site banner"
                    className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="absolute inset-0 shadow-[inset_0_0_8px_rgba(251,207,232,0.8)]" />
                {(title || date || category || (tags && tags.length > 0)) && (
                    <div className="shadow-md w-[70%] md:w-[50%] h-[40%] bg-white/80 text-brand-text font-bold p-4 rounded-2xl border border-white/60 z-10 text-center items-center flex flex-col justify-center backdrop-blur relative top-6">
                        <p className="text-xl md:text-2xl"></p>
                        <p className="text-2xl md:text-4xl text-brand-text mb-2">{title}</p>
                        <p className="text-xs text-brand-muted">{date && postsStr.updatedAt(date)}</p>
                    </div>
                )}
            </div>
        </section>
    );
}