import type { ReactNode } from "react";
import { Loader } from "@mantine/core";
import { homeFeed } from "@/lib/strings";

type SectionBodyProps = {
    loading: boolean;
    error: boolean;
    isEmpty: boolean;
    hasData: boolean;
    /** 首次載入時的佔位內容，高度應接近實際內容，避免資料載入後版面位移（CLS）。 */
    skeleton?: ReactNode;
    children: ReactNode;
};

/** 區塊內的載入 / 錯誤 / 空狀態；已有資料時重新載入只顯示半透明遮罩，避免版面跳動。 */
export default function SectionBody({ loading, error, isEmpty, hasData, skeleton, children }: SectionBodyProps) {
    if (!hasData) {
        if (loading) {
            if (skeleton) return <div aria-busy="true">{skeleton}</div>;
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
