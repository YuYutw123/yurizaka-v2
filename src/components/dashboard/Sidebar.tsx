"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useTransition, useState } from "react";
import SpaceDashboardRoundedIcon from "@mui/icons-material/SpaceDashboardRounded";
import ArticleRoundedIcon from "@mui/icons-material/ArticleRounded";
import ViewCarouselRoundedIcon from "@mui/icons-material/ViewCarouselRounded";
import BadgeRoundedIcon from "@mui/icons-material/BadgeRounded";
import CollectionsRoundedIcon from "@mui/icons-material/CollectionsRounded";
import WorkRoundedIcon from "@mui/icons-material/WorkRounded";
import LogoutRoundedIcon from "@mui/icons-material/LogoutRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import MenuBookRoundedIcon from '@mui/icons-material/MenuBookRounded';
import MenuIcon from '@mui/icons-material/Menu';
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";
import BookmarkRoundedIcon from "@mui/icons-material/BookmarkRounded";
import WebRoundedIcon from "@mui/icons-material/WebRounded";
import HistoryRoundedIcon from "@mui/icons-material/HistoryRounded";
import { dashboard as dashStr, auth } from "@/lib/strings";

type NavItem = {
    title: string;
    href: string;
    icon: React.ElementType;
};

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

    const filteredNavItems = !mounted || !user
        ? []
        : user.role === "viewer"
            ? [
                { title: dashStr.sidebar.myBookmarks, href: "/settings/bookmarks", icon: BookmarkRoundedIcon },
                { title: dashStr.sidebar.personalSettings, href: "/settings", icon: SettingsRoundedIcon }
            ]
            : user.role === "writer"
                ? [
                    { title: dashStr.sidebar.articleManagement, href: "/dashboard/blog", icon: ArticleRoundedIcon },
                    { title: dashStr.sidebar.myBookmarks, href: "/settings/bookmarks", icon: BookmarkRoundedIcon },
                    { title: dashStr.sidebar.personalSettings, href: "/settings", icon: SettingsRoundedIcon },
                ]
            : user.role === "admin"
                ? [
                    { title: dashStr.sidebar.dashboardTitle, href: "/dashboard", icon: SpaceDashboardRoundedIcon },
                    { title: dashStr.sidebar.userManager, href: "/dashboard/users", icon: BadgeRoundedIcon },
                    { title: dashStr.sidebar.bookManagement, href: "/dashboard/books", icon: MenuBookRoundedIcon },
                    { title: dashStr.sidebar.articleManagement, href: "/dashboard/blog", icon: ArticleRoundedIcon },
                    { title: dashStr.sidebar.systemPages, href: "/dashboard/system", icon: WebRoundedIcon },
                    { title: dashStr.sidebar.carouselManagement, href: "/dashboard/carousels", icon: ViewCarouselRoundedIcon },
                    { title: dashStr.sidebar.logManager, href: "/dashboard/system/logs", icon: HistoryRoundedIcon },
                    { title: dashStr.sidebar.myBookmarks, href: "/settings/bookmarks", icon: BookmarkRoundedIcon },
                    { title: dashStr.sidebar.personalSettings, href: "/settings", icon: SettingsRoundedIcon },
                ]
            : [
                // editor / author
                { title: dashStr.sidebar.dashboardTitle, href: "/dashboard", icon: SpaceDashboardRoundedIcon },
                { title: dashStr.sidebar.bookManagement, href: "/dashboard/books", icon: MenuBookRoundedIcon },
                { title: dashStr.sidebar.articleManagement, href: "/dashboard/blog", icon: ArticleRoundedIcon },
                { title: dashStr.sidebar.carouselManagement, href: "/dashboard/carousels", icon: ViewCarouselRoundedIcon },
                { title: dashStr.sidebar.myBookmarks, href: "/settings/bookmarks", icon: BookmarkRoundedIcon },
                { title: dashStr.sidebar.personalSettings, href: "/settings", icon: SettingsRoundedIcon },
            ];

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
                className={`fixed transition-all transition left-0 top-0 z-50 flex h-screen w-64 flex-col bg-white px-4 py-6 transition-[transform,width] duration-200 border-r border-pink-100/60 shadow-[0_10px_30px_rgba(236,72,153,0.04)] ${isCollapsed ? "md:w-20" : "md:w-64"} ${isMobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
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
                            <CloseRoundedIcon fontSize="small" />
                        </button>
                        <button
                            type="button"
                            onClick={onToggleCollapse}
                            className="hidden h-9 w-9 items-center justify-center rounded-lg border border-pink-100 text-pink-600 transition hover:bg-pink-50 md:inline-flex"
                            aria-label={isCollapsed ? dashStr.sidebar.expandLabel : dashStr.sidebar.collapseLabel}
                        >
                            {isCollapsed ? <MenuIcon fontSize="small" /> : <MenuOpenIcon fontSize="small" />}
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
                                    fontSize="small"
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

                <button
                    type="button"
                    onClick={handleLogout}
                    className={`cursor-pointer mt-auto flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition text-[#6b5462] hover:bg-pink-50 hover:text-pink-600 ${isCollapsed ? "md:justify-center md:px-2" : ""
                        }`}
                >
                    <LogoutRoundedIcon
                        fontSize="small"
                        className="text-[#a48a99]"
                    />
                    <span className={isCollapsed ? "md:hidden" : ""}>{auth.logout}</span>
                </button>
            </aside>
        </>
    );
}