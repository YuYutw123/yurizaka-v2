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
    eslint: {
        ignoreDuringBuilds: true,
    },
});

export default nextConfig;