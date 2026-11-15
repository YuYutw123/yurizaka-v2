import { redirect } from "next/navigation";
import DashboardVoteManager from "@/components/dashboard/DashboardVoteManager";
import { requireAuth } from "@/server/requireAuth";

export default async function VotesPage() {
    const user = await requireAuth();
    if (!user || user.role !== "admin") {
        redirect("/dashboard");
    }

    return <DashboardVoteManager />;
}
