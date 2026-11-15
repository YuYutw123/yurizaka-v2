import { buildMetadata } from "@/lib/seo";
import Carousel from "@/components/home/Carousel";
import HomeShowcase from "@/components/home/HomeShowcase";
import { listCarousels } from "@/lib/repositories/carouselRepository";
import type { CarouselDisplay } from "@/types/carousel";

export const metadata = buildMetadata({ path: "/" });

export default async function Page() {
    let carouselItems: CarouselDisplay[] = [];
    
    try {
        carouselItems = await listCarousels();
    } catch (error) {
        console.error("Failed to fetch carousels:", error);
    }

    return (
        <main className="flex flex-col min-h-screen">
            <Carousel items={carouselItems} />
            <HomeShowcase />
        </main>
    );
}