import { common as commonStr } from "@/lib/strings";

interface BookCoverPlaceholderProps {
    className?: string;
    text?: string;
}

export default function BookCoverPlaceholder({ className = "", text }: BookCoverPlaceholderProps) {
    return (
        <div className={`flex h-full w-full flex-col items-center justify-center gap-1 text-[#c9a8b8] bg-pink-50/50 border border-pink-100 rounded-lg ${className}`}>
            <svg className="w-6 h-6 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.746 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
            <span className="text-[10px]">{text ?? commonStr.noCover}</span>
        </div>
    );
}
