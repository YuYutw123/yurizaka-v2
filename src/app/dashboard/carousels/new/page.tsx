import CarouselComposer from "@/components/dashboard/CarouselComposer";

export default function DashboardCarouselNewPage() {
    return (
        <div className="space-y-6">
            <div className="mb-6 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">新增輪播</h1>
                <p className="mt-1 text-sm text-[#8c7382]">建立新的 Carousel 圖片。</p>
            </div>
            <CarouselComposer redirectAfterSave="/dashboard/carousels" />
        </div>
    );
}
