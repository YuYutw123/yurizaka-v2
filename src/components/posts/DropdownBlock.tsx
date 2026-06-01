"use client";

interface DropdownBlockProps {
    children?: React.ReactNode;
    title?: string;
}

export const DropdownBlock: React.FC<DropdownBlockProps> = ({
    children,
    title = "Details",
}) => {
    return (
        <details className="group border border-gray-300 rounded-lg overflow-hidden mb-2">
            <summary className="py-1 px-2 font-semibold cursor-pointer bg-gray-100 hover:bg-gray-200 list-none flex items-center">
                <span className="mr-2 group-open:hidden">▶</span>
                <span className="mr-2 hidden group-open:inline">▼</span>
                {title}
            </summary>

            <div className="px-3 py-2 border-t border-gray-300">
                {children}
            </div>
        </details>
    );
};
