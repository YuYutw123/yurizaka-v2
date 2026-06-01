import { RouteLoadingProvider } from "@/components/utils/RouteLoadingProvider";
import { MantineWrapper } from "@/components/providers/MantineWrapper";
import { ensureAdminExists } from "@/lib/auth";

ensureAdminExists();

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body>
                <MantineWrapper>
                    <RouteLoadingProvider>{children}</RouteLoadingProvider>
                </MantineWrapper>
            </body>
        </html>
    );
}
