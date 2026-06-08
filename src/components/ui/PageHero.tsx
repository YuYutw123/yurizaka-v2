import React, { ReactNode } from "react";

interface PageHeroProps {
    title: string;
    description?: ReactNode;
    maxWidth?: "3xl" | "4xl" | "5xl" | "6xl" | "7xl" | "full";
    children?: ReactNode;
}

const maxWidthMap = {
    "3xl": "max-w-3xl",
    "4xl": "max-w-4xl",
    "5xl": "max-w-5xl",
    "6xl": "max-w-6xl",
    "7xl": "max-w-7xl",
    "full": "max-w-full",
};

export default function PageHero({ title, description, maxWidth = "5xl", children }: PageHeroProps) {
    const maxWidthClass = maxWidthMap[maxWidth] ?? maxWidthMap["5xl"];

    return (
        <section className="relative overflow-hidden bg-transparent">
            {/* Soft Ambient Orbs */}
            <div className="absolute inset-0 pointer-events-none">
                <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-pink-100/60 blur-[100px]" />
                <div className="absolute -bottom-16 -left-16 w-80 h-80 rounded-full bg-pink-200/40 blur-[80px]" />
            </div>

            <div className={`relative mx-auto ${maxWidthClass} px-4 sm:px-8 pt-10 pb-6`}>
                <div className="flex flex-col relative z-10">
                    {children && <div className="mb-4">{children}</div>}
                    <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-brand-text tracking-tight mb-2">
                        {title}
                    </h1>
                    {description && (
                        <div className="text-brand-muted text-sm sm:text-base max-w-2xl leading-relaxed">
                            {typeof description === "string" ? <p>{description}</p> : description}
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}
