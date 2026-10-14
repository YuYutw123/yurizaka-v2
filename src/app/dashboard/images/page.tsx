import { redirect } from "next/navigation";
import DashboardImageManager from "@/components/dashboard/DashboardImageManager";
import { requireAuth } from "@/server/requireAuth";

export default async function ImagesPage() {
    const user = await requireAuth();
    if (!user || user.role !== "admin") {
        redirect("/dashboard");
    }

    return <DashboardImageManager />;
}
