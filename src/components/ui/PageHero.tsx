import React from "react";

interface PageHeroProps {
    title: string;
    description?: string;
    maxWidth?: "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "full";
}

const maxWidthMap = {
    "3xl": "max-w-3xl",
    "4xl": "max-w-4xl",
    "5xl": "max-w-5xl",
    "6xl": "max-w-6xl",
    "7xl": "max-w-7xl",
    "full": "max-w-full",
};

export default function PageHero({ title, description, maxWidth = "5xl" }: PageHeroProps) {
    const maxWidthClass = maxWidthMap[maxWidth] ?? maxWidthMap["5xl"];

    return (
        <section className="relative overflow-hidden border-b border-brand-border">
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-pink-100/50 blur-3xl" />
                <div className="absolute -bottom-16 -left-16 w-80 h-80 rounded-full bg-pink-200/30 blur-3xl" />
            </div>
            <div className={`relative mx-auto ${maxWidthClass} px-4 sm:px-8 py-12`}>
                <h1 className="text-3xl sm:text-4xl font-bold text-brand-text mb-2">{title}</h1>
                {description && <p className="text-brand-muted text-base">{description}</p>}
            </div>
        </section>
    );
}
