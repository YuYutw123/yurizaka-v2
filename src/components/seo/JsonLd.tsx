import { serializeJsonLd } from "@/lib/seo";

/** 輸出 JSON-LD 結構化資料（已跳脫，可安全放入使用者產生的內容） */
export default function JsonLd({ data }: { data: Record<string, unknown> | Record<string, unknown>[] }) {
    return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
