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
    experimental: {
        // 把 CSS 內嵌在 HTML，避免外部樣式表阻擋首次算繪（PageSpeed「會阻斷算繪的要求」）
        inlineCss: true,
    },
    eslint: {
        ignoreDuringBuilds: true,
    },
    // 舊網址永久轉址（查詢參數會自動保留），讓已分享或已被搜尋引擎收錄的連結繼續可用
    async redirects() {
        return [{ source: "/booklists", destination: "/explore/booklists", permanent: true }];
    },
});

export default nextConfig;