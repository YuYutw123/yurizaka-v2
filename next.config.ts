import type { NextConfig } from "next";

import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

const repo = process.env.BASE_PATH || "";

const nextConfig = (phase: string): NextConfig => ({
    // output: "export",
    // 避免在 dev/build 同時跑時互相覆蓋 .next 內容
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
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
