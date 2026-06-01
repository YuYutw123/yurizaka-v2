import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
    const domain = process.env.NEXT_PUBLIC_SITE_URL ?? "https://yurizaka.com";
    return {
        rules: [
            {
                userAgent: "*",
                allow: "/",
                disallow: [
                    "/dashboard/",
                    "/settings/",
                    "/api/",
                    "/auth/",
                    "/login",
                ],
            },
        ],
        sitemap: `${domain}/sitemap.xml`,
    };
}
