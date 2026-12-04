import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// 把前後的斜線都去掉，確保乾淨
const repo = (process.env.BASE_PATH || "").replace(/^\/+|\/+$/g, "");

const nextConfig = (phase: string): NextConfig => ({
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    // 確保開頭只有一個 /，且結尾沒有 /
    basePath: repo ? `/${repo}` : "",
    assetPrefix: repo ? `/${repo}/` : "",
    reactStrictMode: false,
    images: {
        unoptimized: true,
    },
    // 不使用 experimental.inlineCss：本站頁面都是伺服器即時算繪（layout 為 force-dynamic），
    // CSS 內嵌會讓每一次請求的 HTML 多帶 76–200 KB 的樣式，全部算進 Vercel 的 Fast Origin Transfer（Compute → CDN）；
    // 外部樣式表是靜態檔，由 CDN 提供並讓瀏覽器快取
    eslint: {
        ignoreDuringBuilds: true,
    },
    // 舊網址永久轉址（查詢參數會自動保留），讓已分享或已被搜尋引擎收錄的連結繼續可用
    async redirects() {
        return [{ source: "/booklists", destination: "/explore/booklists", permanent: true }];
    },
});

export default nextConfig;