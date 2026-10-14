import { createRequestQueue } from "@/lib/requestQueue";

/** 首頁各區塊共用的請求佇列：各區塊依序載入，不會同時發出請求。 */
export const homeQueue = createRequestQueue();
