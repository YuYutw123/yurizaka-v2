import React from "react";

interface EmptyStateProps {
    message: string;
    icon?: React.ReactNode;
    className?: string;
}

export default function EmptyState({ message, icon, className = "" }: EmptyStateProps) {
    return (
        <div className={`rounded-2xl border border-dashed border-brand-border bg-white p-12 text-center flex flex-col items-center justify-center gap-4 ${className}`}>
            {icon && <div className="text-brand-soft">{icon}</div>}
            <p className="text-brand-soft text-sm">{message}</p>
        </div>
    );
}
