import type { ReactNode } from "react";

type ShowcaseCardProps = {
    title: ReactNode;
    action?: ReactNode;
    children: ReactNode;
};

export default function ShowcaseCard({ title, action, children }: ShowcaseCardProps) {
    return (
        <section className="rounded-lg border border-brand-border bg-white p-4 shadow-sm sm:p-6">
            <header className="mb-4 flex items-center justify-between gap-4">
                <h3 className="m-0 text-lg font-semibold text-[#1e1220]">{title}</h3>
                {action}
            </header>
            {children}
        </section>
    );
}
