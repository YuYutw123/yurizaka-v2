"use client";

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
                <div className="absolute inset-0 shadow-[inset_0_0_8px_theme(colors.pale.300/0.80)]" />
                {(title || date || category || (tags && tags.length > 0)) && (
                    <div className="shadow-sm shadow-pale-900 w-[70%] md:w-[50%] h-[40%] bg-pale-50/80 text-pale-800 font-bold p-4 rounded-md z-10 text-center items-center flex flex-col justify-center backdrop-blur relative top-6">
                        <p className="text-xl md:text-2xl"></p>
                        <p className="text-2xl md:text-4xl text-pale-900 mb-2">{title}</p>
                        <p className="text-xs text-pale-500">更新於{date}</p>
                    </div>
                )}
            </div>
        </section>
    );
}