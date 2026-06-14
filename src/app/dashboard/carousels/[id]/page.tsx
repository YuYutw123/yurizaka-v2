import { notFound } from "next/navigation";
import { getCarouselById } from "@/lib/repositories/carouselRepository";
import CarouselComposer from "@/components/dashboard/CarouselComposer";
import { dashboard as dashStr } from "@/lib/strings";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

type DashboardCarouselEditPageProps = {
    params: Promise<{ id: string }>;
};

export default async function DashboardCarouselEditPage({ params }: DashboardCarouselEditPageProps) {
    const { id } = await params;
    const carousel = await getCarouselById(id);
    if (!carousel) notFound();

    return (
        <div className="space-y-6">
            <div className="mb-6 border-b border-[#f3d5e4] pb-4">
                <h1 className="text-2xl font-bold text-[#2d1c26]">{dashStr.carousel.editCarousel}</h1>
                <p className="mt-1 text-sm text-[#8c7382]">{dashStr.carousel.editingPrefix(carousel.title)}</p>
            </div>
            <CarouselComposer carousel={carousel} redirectAfterSave="/dashboard/carousels" />
        </div>
    );
}
