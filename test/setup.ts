import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";

// jsdom 缺少 Mantine 需要的瀏覽器 API，提供最小替身
if (typeof window !== "undefined") {
    window.matchMedia ??= ((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
    })) as typeof window.matchMedia;

    globalThis.ResizeObserver ??= class {
        observe() {}
        unobserve() {}
        disconnect() {}
    };

    Element.prototype.scrollIntoView ??= () => {};
}

// jsdom 環境下每個測試後清掉 render 的 DOM 與 sessionStorage
afterEach(async () => {
    if (typeof window === "undefined") return;
    const { cleanup } = await import("@testing-library/react");
    cleanup();
    window.sessionStorage.clear();
});
