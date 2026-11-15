import FeedSection from "./showcase/FeedSection";
import RecommendedBooksSection from "./showcase/RecommendedBooksSection";
import { homeFeed } from "@/lib/strings";

/** 推薦書籍在手機版排在第幾個動態區塊之後（最新資訊下面） */
const RECOMMENDED_AFTER = 1;

/**
 * 首頁動態區：每個區塊各自請求自己的資料，並透過 homeQueue 依序載入。
 * 手機版單欄依 DOM 順序排列：資訊 → 推薦書籍 → 公告 → 徵稿；
 * 桌機版推薦書籍固定在右欄，橫跨左欄所有區塊的列。
 */
export default function HomeShowcase() {
    const sections = homeFeed.sections.map((section) => (
        <FeedSection key={section.category} category={section.category} title={section.title} />
    ));

    return (
        <div className="bg-[#f7eef4] px-0 md:px-8">
            <div className="mx-auto flex max-w-[1320px] flex-col gap-6 px-6 py-12 md:grid md:grid-cols-12 md:items-start md:gap-x-4 [&>*:not(aside)]:md:col-span-8 [&>*:not(aside)]:md:col-start-1">
                {sections.slice(0, RECOMMENDED_AFTER)}
                <aside className="md:col-span-4 md:col-start-9" style={{ gridRow: `1 / span ${sections.length}` }}>
                    <RecommendedBooksSection />
                </aside>
                {sections.slice(RECOMMENDED_AFTER)}
            </div>
        </div>
    );
}
