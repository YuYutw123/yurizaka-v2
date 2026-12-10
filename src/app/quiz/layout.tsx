import "@/styles/globals.css";
import AgeVerificationOverlay from "@/components/utils/AgeVerificationOverlay";

/** 測驗站（quiz.yurizaka.com）：不含主站導覽列與頁尾，保留年齡確認 */
export default function QuizLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <div className="font-notoTC flex min-h-screen flex-col bg-gradient-to-b from-[#fff6fb] to-white">
            <AgeVerificationOverlay />
            {children}
        </div>
    );
}
