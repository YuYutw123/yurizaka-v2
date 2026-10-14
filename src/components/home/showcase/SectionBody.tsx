import type { ReactNode } from "react";
import { Loader } from "@mantine/core";
import { homeFeed } from "@/lib/strings";

type SectionBodyProps = {
    loading: boolean;
    error: boolean;
    isEmpty: boolean;
    hasData: boolean;
    children: ReactNode;
};

/** 區塊內的載入 / 錯誤 / 空狀態；已有資料時重新載入只顯示半透明遮罩，避免版面跳動。 */
export default function SectionBody({ loading, error, isEmpty, hasData, children }: SectionBodyProps) {
    if (!hasData) {
        if (loading) {
            return (
                <div className="flex min-h-32 items-center justify-center">
                    <Loader size="sm" color="pink" />
                </div>
            );
        }
        if (error) return <p className="py-6 text-center text-sm text-[#d63a7a]">{homeFeed.loadFailed}</p>;
    }

    if (isEmpty) return <p className="py-6 text-center text-sm text-brand-soft">{homeFeed.empty}</p>;

    return (
        <div className="relative" aria-busy={loading}>
            {children}
            {loading && (
                <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                    <Loader size="sm" color="pink" />
                </div>
            )}
        </div>
    );
}
