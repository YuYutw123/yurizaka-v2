// pre-commit 只檢查本次 commit 有變更（staged）的檔案
const quote = (files) => files.map((f) => JSON.stringify(f)).join(" ");

export default {
    // ESLint 自動修正；有 error 時中止 commit（warning 不擋）
    "*.{ts,tsx,mts,mjs}": (files) => `eslint --fix --no-warn-ignored ${quote(files)}`,
    // 只跑與變更檔案相關的測試
    "src/**/*.{ts,tsx}": (files) => `vitest related --run --passWithNoTests ${quote(files)}`,
};
