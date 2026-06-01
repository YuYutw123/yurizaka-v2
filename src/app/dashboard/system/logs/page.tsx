import DashboardLogManager from "@/components/dashboard/DashboardLogManager";
import { requireAuth } from "@/server/requireAuth";
import { redirect } from "next/navigation";

export default async function LogsPage() {
    const user = await requireAuth();
    if (!user || user.role !== "admin") {
        redirect("/dashboard");
    }

    return <DashboardLogManager />;
}
