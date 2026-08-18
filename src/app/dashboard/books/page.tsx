import { redirect } from "next/navigation";
import { requireAuth } from "@/server/requireAuth";
import DashboardBookManager from "@/components/dashboard/DashboardBookManager";

export default async function DashboardBooksPage() {
    const user = await requireAuth();
    // writer 無法存取書籍管理
    if (user.role === "writer" || user.role === "viewer") {
        redirect("/dashboard");
    }
    return <DashboardBookManager />;
}
