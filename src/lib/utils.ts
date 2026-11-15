import { format } from "date-fns";
import { zhTW } from "date-fns/locale";

export function formatDate(
    value: string | Date | null | undefined,
    formatStr: string = "yyyy-MM-dd",
    options?: Parameters<typeof format>[2]
) {
    if (!value) return "";
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
        return typeof value === "string" ? value : "";
    }
    return format(date, formatStr, { locale: zhTW, ...options });
}

/**
 * 日期時間，固定以台灣時間顯示為 `yyyy-MM-dd HH:mm`。
 * 伺服器（UTC）與瀏覽器渲染結果一致，用於活動的開始 / 截止時間。
 */
export function formatDateTime(value: string | Date | null | undefined, timeZone: string = "Asia/Taipei"): string {
    if (!value) return "";
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    const parts = new Intl.DateTimeFormat("en-CA", {
        timeZone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
    }).formatToParts(date);
    const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
    return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

export function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "剛剛";
    if (mins < 60) return `${mins} 分鐘前`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} 小時前`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days} 天前`;
    return format(new Date(dateStr), "yyyy-MM-dd");
}

export function getEditionBadgeColor(edition: string | null) {
  if (!edition) return "gray";
  if (edition.includes("完結")) return "green";
  if (edition.includes("初版")) return "blue";
  if (edition.includes("特裝")) return "grape";
  if (edition.includes("限定")) return "red";
  if (edition.includes("電子")) return "cyan";
  return "pink";
}

export function formatBytes(bytes: number): string {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
    const value = bytes / 1024 ** i;
    return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}
