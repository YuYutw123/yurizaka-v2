"use client";

import { IconHome, IconLayoutSidebarLeftCollapse, IconLogout, IconMenu2, IconX } from "@tabler/icons-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useTransition, useState } from "react";
import { dashboard as dashStr, auth } from "@/lib/strings";
import { getDashboardNav } from "./navigation";

type SidebarProps = {
    isCollapsed: boolean;
    isMobileOpen: boolean;
    onToggleCollapse: () => void;
    onMobileClose: () => void;
};

export default function Sidebar({
    isCollapsed,
    isMobileOpen,
    onToggleCollapse,
    onMobileClose,
}: SidebarProps) {
    const pathname = usePathname();
    const isSettings = pathname?.startsWith("/settings");
    const router = useRouter();
    const [, startTransition] = useTransition();
    const [mounted, setMounted] = useState(false);
    const [user, setUser] = useState<{ role: string; username?: string } | null>(null);

    const isActive = (href: string) => pathname === href;

    useEffect(() => {
        setMounted(true);
        fetch("/api/auth/me")
            .then((res) => (res.ok ? res.json() : null))
            .then((payload) => {
                setUser(payload?.user ?? null);
            })
            .catch(() => {
                setUser(null);
            });
    }, []);

    // 導覽項目與後台概覽頁的功能卡片共用同一份清單（見 navigation.ts）
    const filteredNavItems = !mounted || !user ? [] : getDashboardNav(user.role);

    const handleLogout = () => {
        onMobileClose();
        startTransition(async () => {
            await fetch("/api/auth/logout", { method: "POST" });
            window.location.href = "/login";
        });
    };

    // 1) 初次載入時，從 localStorage 套用狀態
    useEffect(() => {
        try {
            const stored = localStorage.getItem("sidebar:collapsed");
            if (stored != null) {
                const wantCollapsed = stored === "1";
                if (wantCollapsed !== isCollapsed) onToggleCollapse();
            }
        } catch { }
        // run once on mount
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // 2) 當狀態變更時，寫回 localStorage
    useEffect(() => {
        try {
            localStorage.setItem("sidebar:collapsed", isCollapsed ? "1" : "0");
        } catch { }
    }, [isCollapsed]);

    return (
        <>
            <div
                className={`fixed inset-0 z-40 bg-black/30 transition-opacity duration-300 md:hidden ${isMobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
                    }`}
                onClick={onMobileClose}
                aria-hidden={!isMobileOpen}
            />
            <aside
                className={`fixed transition-all transition left-0 top-0 z-50 flex h-dvh w-64 flex-col overflow-y-auto bg-white px-4 py-6 transition-[transform,width] duration-200 border-r border-pink-100/60 shadow-[0_10px_30px_rgba(236,72,153,0.04)] ${isCollapsed ? "md:w-20" : "md:w-64"} ${isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
                    }`}
            >
                <div className={`flex items-center ${isCollapsed ? "justify-center" : "gap-3 justify-between"}`}>
                    <div className="flex items-center gap-3">
                        <div className={`text-left ${isCollapsed ? "md:hidden" : ""}`}>
                            <p className="text-xs uppercase tracking-[0.2em] text-[#a48a99]">
                                {user?.username || "Hello"}
                            </p>
                            <p className="mt-1 font-semibold transition-all duration-200 text-pink-600 text-2xl">
                                {dashStr.sidebar.dashboardTitle}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={onMobileClose}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg md:hidden text-pink-600 hover:bg-pink-50"
                            aria-label={dashStr.sidebar.closeMenuLabel}
                        >
                            <IconX size={20} />
                        </button>
                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            className="hidden h-9 w-9 items-center justify-center rounded-lg border border-pink-100 text-pink-600 transition hover:bg-pink-50 md:inline-flex"
                            aria-label={isCollapsed ? dashStr.sidebar.expandLabel : dashStr.sidebar.collapseLabel}
                        >
                            {isCollapsed ? <IconMenu2 size={20} /> : <IconLayoutSidebarLeftCollapse size={20} />}
                        </button>
                    </div>
                </div>
                <nav className="mt-8 space-y-2">
                    {filteredNavItems.map(({ title, href, icon: Icon }) => {
                        const active = isActive(href);
                        return (
                            <Link
                                key={href}
                                href={href}
                                title={isCollapsed ? title : undefined}
                                onClick={onMobileClose}
                                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition ${active
                                    ? "bg-pink-50 text-pink-600"
                                    : "text-[#6b5462] hover:bg-pink-50/50 hover:text-pink-600"
                                    } ${isCollapsed ? "md:gap-0 md:justify-center md:px-2" : ""}`}
                            >
                                <Icon
                                    size={20}
                                    className={
                                        active
                                            ? "text-pink-600"
                                            : "text-[#a48a99]"
                                    }
                                />
                                <span className={isCollapsed ? "md:hidden" : ""}>{title}</span>
                            </Link>
                        );
                    })}
                </nav>

                <div className="mt-4 space-y-2 border-t border-pink-100/60 pt-4">
                    <Link
                        href="/"
                        title={isCollapsed ? auth.backToHome : undefined}
                        onClick={onMobileClose}
                        className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition text-[#6b5462] hover:bg-pink-50 hover:text-pink-600 ${isCollapsed ? "md:justify-center md:px-2" : ""
                            }`}
                    >
                        <IconHome size={20} className="text-[#a48a99]" />
                        <span className={isCollapsed ? "md:hidden" : ""}>{auth.backToHome}</span>
                    </Link>
                    <button
                        type="button"
                        onClick={handleLogout}
                        title={isCollapsed ? auth.logout : undefined}
                        className={`cursor-pointer flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition text-[#6b5462] hover:bg-pink-50 hover:text-pink-600 ${isCollapsed ? "md:justify-center md:px-2" : ""
                            }`}
                    >
                        <IconLogout size={20} className="text-[#a48a99]" />
                        <span className={isCollapsed ? "md:hidden" : ""}>{auth.logout}</span>
                    </button>
                </div>
            </aside>
        </>
    );
}