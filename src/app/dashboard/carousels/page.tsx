import { redirect } from "next/navigation";
import { requireAuth } from "@/server/requireAuth";
import { listCarousels } from "@/lib/repositories/carouselRepository";
import DashboardCarouselManager from "@/components/dashboard/DashboardCarouselManager";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const fetchCache = "force-no-store";

export default async function DashboardCarouselsPage() {
    const user = await requireAuth();
    // writer 無法存取輯播管理
    if (user.role === "writer" || user.role === "viewer") {
        redirect("/dashboard");
    }
    const items = await listCarousels();
    return <DashboardCarouselManager initialCarousels={items} />;
}
