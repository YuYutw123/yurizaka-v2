import Carousel from "@/components/home/Carousel";
import HomeShowcase from "@/components/home/HomeShowcase";
import { listCarousels } from "@/lib/repositories/carouselRepository";
import type { CarouselDisplay } from "@/types/carousel";

export default async function Page() {
    let carouselItems: CarouselDisplay[] = [];
    
    try {
        carouselItems = await listCarousels();
    } catch (error) {
        console.error("Failed to fetch carousels:", error);
    }

    return (
        <main className="flex flex-col min-h-screen">
            <div className="h-[200px] md:h-[450px] w-full">
                <Carousel items={carouselItems} />
            </div>
            <HomeShowcase />
        </main>
    );
}