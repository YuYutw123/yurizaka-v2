import DashboardUserManager from "@/components/dashboard/DashboardUserManager";
import { requireAuth } from "@/server/requireAuth";
import { redirect } from "next/navigation";

export default async function UsersPage() {
    const user = await requireAuth();
    if (!user || user.role !== "admin") {
        redirect("/dashboard");
    }

    return <DashboardUserManager currentUserId={user.id} />;
}
