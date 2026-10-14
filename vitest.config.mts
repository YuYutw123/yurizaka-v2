import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const src = fileURLToPath(new URL("./src", import.meta.url));

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: [
            { find: /^@\//, replacement: `${src}/` },
            // server-only 在 Next 以外的環境 import 會丟錯，測試時換成空模組
            { find: /^server-only$/, replacement: fileURLToPath(new URL("./test/stubs/server-only.ts", import.meta.url)) },
        ],
    },
    test: {
        // 預設 node 環境；需要 DOM 的測試檔在開頭加上 `// @vitest-environment jsdom`
        environment: "node",
        include: ["src/**/*.test.{ts,tsx}"],
        setupFiles: ["./test/setup.ts"],
        restoreMocks: true,
        unstubEnvs: true,
        unstubGlobals: true,
        coverage: {
            provider: "v8",
            include: ["src/lib/**", "src/hooks/**", "src/components/**", "src/app/api/**"],
            reporter: ["text-summary", "lcov"],
        },
    },
});
