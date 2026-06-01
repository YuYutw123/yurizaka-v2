import React from "react";

interface SectionHeadingProps {
    children: React.ReactNode;
    rightSlot?: React.ReactNode;
}

export default function SectionHeading({ children, rightSlot }: SectionHeadingProps) {
    return (
        <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-brand-text flex items-center gap-2">
                <span className="w-1 h-5 rounded-full bg-pink-400 inline-block" />
                {children}
            </h2>
            {rightSlot && <span className="text-xs text-brand-soft">{rightSlot}</span>}
        </div>
    );
}
