import { describe, expect, it } from "vitest";
import { DASHBOARD_HOME_HREF, DASHBOARD_NAV, getDashboardNav, getDashboardOverviewItems } from "./navigation";

const hrefs = (items: { href: string }[]) => items.map((item) => item.href);

describe("後台導覽", () => {
    it("每個角色的側邊欄項目與順序（與改成共用清單之前一致）", () => {
        expect(hrefs(getDashboardNav("admin"))).toEqual([
            "/dashboard",
            "/dashboard/users",
            "/dashboard/books",
            "/dashboard/blog",
            "/dashboard/system",
            "/dashboard/carousels",
            "/dashboard/votes",
            "/dashboard/images",
            "/dashboard/system/logs",
            "/settings/bookmarks",
            "/settings",
        ]);
        for (const role of ["editor", "author"]) {
            expect(hrefs(getDashboardNav(role)), role).toEqual([
                "/dashboard",
                "/dashboard/books",
                "/dashboard/blog",
                "/dashboard/carousels",
                "/settings/bookmarks",
                "/settings",
            ]);
        }
        expect(hrefs(getDashboardNav("writer"))).toEqual(["/dashboard/blog", "/settings/bookmarks", "/settings"]);
        expect(hrefs(getDashboardNav("viewer"))).toEqual(["/settings/bookmarks", "/settings"]);
    });

    it("概覽頁的功能卡片＝側邊欄的項目，只是不列出概覽頁自己（兩邊不會不同步）", () => {
        for (const role of ["admin", "editor", "author", "writer", "viewer"]) {
            const nav = hrefs(getDashboardNav(role));
            expect(hrefs(getDashboardOverviewItems(role)), role).toEqual(nav.filter((href) => href !== DASHBOARD_HOME_HREF));
        }
    });

    it("admin 的概覽頁包含投票活動、我的收藏與個人設定", () => {
        const overview = hrefs(getDashboardOverviewItems("admin"));
        expect(overview).toEqual(expect.arrayContaining(["/dashboard/votes", "/settings/bookmarks", "/settings"]));
        expect(overview).not.toContain("/dashboard");
    });

    it("角色未知、空值時什麼都不顯示", () => {
        for (const role of ["guest", "", null, undefined]) {
            expect(getDashboardNav(role)).toEqual([]);
            expect(getDashboardOverviewItems(role)).toEqual([]);
        }
    });

    it("清單裡沒有重複的網址或標題，每個項目都有圖示", () => {
        expect(new Set(DASHBOARD_NAV.map((item) => item.href)).size).toBe(DASHBOARD_NAV.length);
        expect(new Set(DASHBOARD_NAV.map((item) => item.title)).size).toBe(DASHBOARD_NAV.length);
        expect(DASHBOARD_NAV.every((item) => item.title && item.icon)).toBe(true);
    });
});
