import { listCarousels } from "@/lib/repositories/carouselRepository";
import DashboardCarouselManager from "@/components/dashboard/DashboardCarouselManager";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export default async function DashboardCarouselsPage() {
    const items = await listCarousels();

    return <DashboardCarouselManager initialCarousels={items} />;
}
