import type { MetadataRoute } from "next";
import { site } from "@/lib/strings";

export default function manifest(): MetadataRoute.Manifest {
    return {
        name: site.title,
        short_name: site.name,
        description: site.description,
        lang: "zh-Hant-TW",
        start_url: "/",
        display: "standalone",
        background_color: "#fff6fb",
        theme_color: "#f472b6",
        icons: [
            { src: "/favicon.png", sizes: "192x192", type: "image/png" },
            { src: "/logo.png", sizes: "1497x1497", type: "image/png", purpose: "any" },
        ],
    };
}
