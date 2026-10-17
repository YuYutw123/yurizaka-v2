import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                userAgent: "*",
                allow: "/",
                // 後台、個人頁與 API 不需被爬取（頁面本身也有 noindex）
                disallow: ["/dashboard/", "/settings/", "/api/", "/auth/", "/login"],
            },
        ],
        sitemap: `${SITE_URL}/sitemap.xml`,
        host: SITE_URL,
    };
}
