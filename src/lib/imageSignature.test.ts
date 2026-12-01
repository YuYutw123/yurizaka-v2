import { describe, expect, it } from "vitest";
import { detectImageType } from "./imageSignature";

const bytes = (...values: number[]) => new Uint8Array([...values, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
const ascii = (text: string) => [...text].map((c) => c.charCodeAt(0));

describe("detectImageType", () => {
    it("辨識 JPEG、PNG、GIF、WebP", () => {
        expect(detectImageType(bytes(0xff, 0xd8, 0xff, 0xe0))?.mime).toBe("image/jpeg");
        expect(detectImageType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))?.mime).toBe("image/png");
        expect(detectImageType(bytes(...ascii("GIF89a")))?.mime).toBe("image/gif");
        expect(detectImageType(bytes(...ascii("GIF87a")))?.mime).toBe("image/gif");
        expect(detectImageType(new Uint8Array([...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBP")]))?.mime).toBe("image/webp");
    });

    it("拒絕 SVG、HTML、純文字、其他 RIFF 容器與空檔案", () => {
        expect(detectImageType(new Uint8Array(ascii("<svg xmlns=")))).toBeNull();
        expect(detectImageType(new Uint8Array(ascii("<html>")))).toBeNull();
        expect(detectImageType(new Uint8Array(ascii("hello world")))).toBeNull();
        expect(detectImageType(new Uint8Array([...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WAVE")]))).toBeNull();
        expect(detectImageType(new Uint8Array(0))).toBeNull();
    });
});
