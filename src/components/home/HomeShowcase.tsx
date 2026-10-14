import FeedSection from "./showcase/FeedSection";
import RecommendedBooksSection from "./showcase/RecommendedBooksSection";
import { homeFeed } from "@/lib/strings";

/** 首頁動態區：每個區塊各自請求自己的資料，並透過 homeQueue 依序載入。 */
export default function HomeShowcase() {
    return (
        <div className="bg-[#f7eef4] px-0 md:px-8">
            <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-4 px-6 py-12 md:grid-cols-12">
                <div className="flex flex-col gap-6 md:col-span-8">
                    {homeFeed.sections.map((section) => (
                        <FeedSection key={section.category} category={section.category} title={section.title} />
                    ))}
                </div>
                <aside className="md:col-span-4">
                    <RecommendedBooksSection />
                </aside>
            </div>
        </div>
    );
}
