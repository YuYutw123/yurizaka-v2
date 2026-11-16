import type { ElementType } from "react";
import {
    IconArticle,
    IconBook2,
    IconBookmark,
    IconBrowser,
    IconCarouselHorizontal,
    IconChecklist,
    IconHistory,
    IconId,
    IconLayoutDashboard,
    IconPhoto,
    IconSettings,
} from "@tabler/icons-react";
import { dashboard as dashStr } from "@/lib/strings";
import type { UserRole } from "@/types/user";

export type DashboardNavItem = {
    title: string;
    href: string;
    icon: ElementType;
    /** 可以看到這個項目的角色 */
    roles: readonly UserRole[];
};

/** 後台首頁（概覽）的網址：側邊欄有這個項目，概覽頁本身的功能卡片不重複列出 */
export const DASHBOARD_HOME_HREF = "/dashboard";

const ALL_ROLES: readonly UserRole[] = ["admin", "editor", "author", "writer", "viewer"];
const CONTENT_EDITORS: readonly UserRole[] = ["admin", "editor", "author"];

/**
 * 後台所有導覽項目的唯一來源，順序就是顯示順序。
 * 左側的側邊欄與後台概覽頁的功能卡片都從這裡取得，新增或調整項目只改這裡，兩邊才會一致。
 */
export const DASHBOARD_NAV: readonly DashboardNavItem[] = [
    { title: dashStr.sidebar.dashboardTitle, href: DASHBOARD_HOME_HREF, icon: IconLayoutDashboard, roles: CONTENT_EDITORS },
    { title: dashStr.sidebar.userManager, href: "/dashboard/users", icon: IconId, roles: ["admin"] },
    { title: dashStr.sidebar.bookManagement, href: "/dashboard/books", icon: IconBook2, roles: CONTENT_EDITORS },
    { title: dashStr.sidebar.articleManagement, href: "/dashboard/blog", icon: IconArticle, roles: [...CONTENT_EDITORS, "writer"] },
    { title: dashStr.sidebar.systemPages, href: "/dashboard/system", icon: IconBrowser, roles: ["admin"] },
    { title: dashStr.sidebar.carouselManagement, href: "/dashboard/carousels", icon: IconCarouselHorizontal, roles: CONTENT_EDITORS },
    { title: dashStr.sidebar.voteManager, href: "/dashboard/votes", icon: IconChecklist, roles: ["admin"] },
    { title: dashStr.sidebar.imageManager, href: "/dashboard/images", icon: IconPhoto, roles: ["admin"] },
    { title: dashStr.sidebar.logManager, href: "/dashboard/system/logs", icon: IconHistory, roles: ["admin"] },
    { title: dashStr.sidebar.myBookmarks, href: "/settings/bookmarks", icon: IconBookmark, roles: ALL_ROLES },
    { title: dashStr.sidebar.personalSettings, href: "/settings", icon: IconSettings, roles: ALL_ROLES },
];

/** 這個角色在側邊欄看得到的項目；角色未知時什麼都不顯示 */
export function getDashboardNav(role: string | null | undefined): DashboardNavItem[] {
    return DASHBOARD_NAV.filter((item) => (item.roles as readonly string[]).includes(role ?? ""));
}

/** 後台概覽頁的功能卡片：與側邊欄相同的項目，只是不列出概覽頁自己 */
export function getDashboardOverviewItems(role: string | null | undefined): DashboardNavItem[] {
    return getDashboardNav(role).filter((item) => item.href !== DASHBOARD_HOME_HREF);
}
