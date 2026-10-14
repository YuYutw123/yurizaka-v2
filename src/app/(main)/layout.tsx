import type { Metadata } from "next";
import "@/styles/globals.css";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import { RouteLoadingProvider } from "@/components/utils/RouteLoadingProvider";
import { site } from "@/lib/strings";

import AgeVerificationOverlay from "@/components/utils/AgeVerificationOverlay";

export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <RouteLoadingProvider>
            <div className="overflow-clip font-notoTC flex flex-col min-h-screen">
                <AgeVerificationOverlay />
                <Navbar />
                {children}
                <Footer />
            </div>
        </RouteLoadingProvider>
    );
}
