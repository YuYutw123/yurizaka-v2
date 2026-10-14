import type { StorageImage } from "@/types/storage-image";

/** 目前仍有效（引用來源未被刪除）的引用 */
export const liveUsages = (img: StorageImage) => img.usages.filter((u) => !u.deleted);
