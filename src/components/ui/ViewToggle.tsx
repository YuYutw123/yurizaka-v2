import React from "react";

interface ViewToggleProps {
    viewMode: "list" | "grid";
    onChange: (mode: "list" | "grid") => void;
    listTitle?: string;
    gridTitle?: string;
    className?: string;
}

export default function ViewToggle({ viewMode, onChange, listTitle = "List View", gridTitle = "Grid View", className = "" }: ViewToggleProps) {
    return (
        <div className={`flex items-center gap-1 rounded-lg border border-brand-border bg-white p-1 shadow-sm shrink-0 ${className}`}>
            <button onClick={() => onChange("list")}
                title={listTitle}
                className={`flex items-center justify-center w-7 h-7 rounded transition ${viewMode === "list" ? "bg-pink-100 text-pink-600" : "text-brand-soft hover:text-pink-500"}`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
            </button>
            <button onClick={() => onChange("grid")}
                title={gridTitle}
                className={`flex items-center justify-center w-7 h-7 rounded transition ${viewMode === "grid" ? "bg-pink-100 text-pink-600" : "text-brand-soft hover:text-pink-500"}`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            </button>
        </div>
    );
}
