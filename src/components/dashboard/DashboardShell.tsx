"use client";

import { ReactNode, useCallback, useEffect, useState } from "react";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import Sidebar from "@/components/dashboard/Sidebar";
import { usePathname } from "next/navigation";
import DashboardLoadingViewport from "@/components/utils/DashboardLoadingViewport";
import { DashboardLoadingProvider } from "@/components/utils/DashboardLoadingProvider";
import { DashboardLayoutContext } from "@/components/dashboard/DashboardLayoutContext";
import { dashboard as dashStr } from "@/lib/strings";

export default function DashboardShell({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    const isSettings = pathname?.startsWith("/settings");
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isMobileOpen, setIsMobileOpen] = useState(false);

    const toggleCollapse = useCallback(() => {
        setIsCollapsed((prev) => !prev);
    }, []);

    const openMobile = useCallback(() => {
        setIsMobileOpen(true);
    }, []);

    const closeMobile = useCallback(() => {
        setIsMobileOpen(false);
    }, []);

    useEffect(() => {
        if (typeof document === "undefined") return;
        document.body.style.overflow = isMobileOpen ? "hidden" : "";
        return () => {
            document.body.style.overflow = "";
        };
    }, [isMobileOpen]);

    const sidebarOffset = isCollapsed ? 80 : 256;

    return (
        <DashboardLayoutContext.Provider
            value={{ sidebarOffset, isCollapsed }}
        >
            <div className={`flex min-h-screen transition-colors duration-200 text-[#2d1c26]`}>
                <Sidebar
                    isCollapsed={isCollapsed}
                    isMobileOpen={isMobileOpen}
                    onToggleCollapse={toggleCollapse}
                    onMobileClose={closeMobile}
                />
                <div
                    className={`flex flex-1 flex-col min-w-0 transition-[margin-left] duration-300 ${isCollapsed ? "md:ml-20" : "md:ml-64"
                        }`}
                >
                    <div className="sticky top-0 z-30 flex items-center gap-2 border-b border-pink-100 bg-white/90 px-4 py-3 backdrop-blur text-[#2d1c26] md:hidden">
                        <button
                            type="button"
                            onClick={openMobile}
                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-pink-200 text-pink-600 transition hover:bg-pink-50"
                            aria-label={dashStr.sidebar.openMenuLabel}
                        >
                            <MenuRoundedIcon fontSize="small" />
                        </button>
                        <p className="text-sm font-medium text-pink-800">
                            {isSettings ? dashStr.sidebar.personalSettingsTitle : dashStr.sidebar.dashboardTitle}
                        </p>
                    </div>
                    <DashboardLoadingProvider>
                        <DashboardLoadingViewport>
                            <div className="flex-1 px-4 py-8 sm:px-6 lg:px-10">
                                {children}
                            </div>
                        </DashboardLoadingViewport>
                    </DashboardLoadingProvider>
                </div>
            </div>
        </DashboardLayoutContext.Provider>
    );
}