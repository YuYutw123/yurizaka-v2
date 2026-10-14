import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";

// jsdom 環境下每個測試後清掉 render 的 DOM 與 sessionStorage
afterEach(async () => {
    if (typeof window === "undefined") return;
    const { cleanup } = await import("@testing-library/react");
    cleanup();
    window.sessionStorage.clear();
});
