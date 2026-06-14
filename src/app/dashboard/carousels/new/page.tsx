import CarouselComposer from "@/components/dashboard/CarouselComposer";
import { dashboard as dashStr } from "@/lib/strings";

export default function DashboardCarouselNewPage() {
    return (
        <div className="space-y-6">
            <div className="mb-6 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.carousel.newCarouselTitle}</h1>
                <p className="mt-1 text-sm text-[#8c7382]">{dashStr.carousel.newCarouselDesc}</p>
            </div>
            <CarouselComposer redirectAfterSave="/dashboard/carousels" />
        </div>
    );
}
