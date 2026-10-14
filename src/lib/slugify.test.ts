import { describe, expect, it } from "vitest";
import { toSlug } from "./slugify";

describe("toSlug", () => {
    it.each([
        ["Lethal Company Mod", "lethal-company-mod"],
        ["  Hello,   World!!  ", "hello-world"],
        ["Café Crème", "cafe-creme"],
        ["snake_case-ok", "snake_case-ok"],
        ["百合 Yuri 2026", "yuri-2026"],
    ])("%s → %s", (input, expected) => {
        expect(toSlug(input)).toBe(expected);
    });

    it("全是非 ASCII 字元時退回 post", () => {
        expect(toSlug("百合作品推薦")).toBe("post");
        expect(toSlug("")).toBe("post");
    });
});
