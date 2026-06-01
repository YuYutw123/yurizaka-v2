export function formatDate(value: string | null, options?: Intl.DateTimeFormatOptions) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return value;
    return date.toLocaleDateString("zh-TW", options ?? {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });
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
    return new Date(dateStr).toLocaleDateString("zh-TW");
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
