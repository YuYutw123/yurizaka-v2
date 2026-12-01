/** 上傳圖片的大小上限與格式驗證（以檔案開頭的 magic number 判斷，不信任副檔名與瀏覽器回報的 MIME） */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10MB

export type DetectedImage = { mime: "image/jpeg" | "image/png" | "image/gif" | "image/webp"; ext: "jpg" | "png" | "gif" | "webp" };

/** 前端 <input accept> 與後端允許的格式保持一致（刻意不含 SVG，避免內嵌腳本） */
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

const startsWith = (bytes: Uint8Array, signature: number[], offset = 0) => signature.every((b, i) => bytes[offset + i] === b);

/** 依檔案開頭位元組辨識圖片格式；不是允許的格式回傳 null */
export function detectImageType(bytes: Uint8Array): DetectedImage | null {
    if (startsWith(bytes, [0xff, 0xd8, 0xff])) return { mime: "image/jpeg", ext: "jpg" };
    if (startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: "image/png", ext: "png" };
    // GIF87a / GIF89a
    if (startsWith(bytes, [0x47, 0x49, 0x46, 0x38]) && (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61) return { mime: "image/gif", ext: "gif" };
    // RIFF....WEBP
    if (startsWith(bytes, [0x52, 0x49, 0x46, 0x46]) && startsWith(bytes, [0x57, 0x45, 0x42, 0x50], 8)) return { mime: "image/webp", ext: "webp" };
    return null;
}
