import type { Metadata } from "next";
import { site } from "@/lib/strings";

/** 正式站網址（不含結尾斜線），用於 canonical、sitemap、JSON-LD */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://yurizaka.com").replace(/\/+$/, "");

/** 預設分享圖（app/opengraph-image.tsx 產生，1200×630） */
export const DEFAULT_OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: site.title };

/** 站內路徑轉成絕對網址；已是絕對網址則原樣回傳 */
export function absoluteUrl(path: string): string {
    if (/^https?:\/\//i.test(path)) return path;
    return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** 從 Markdown / HTML 擷取純文字摘要，供 meta description 使用 */
export function plainTextExcerpt(source: string | null | undefined, maxLength = 150): string {
    const text = (source ?? "")
        .replace(/```[\s\S]*?```/g, " ")
        .replace(/<[^>]*>/g, " ")
        .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
        .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
        .replace(/^:::.*$/gm, " ")
        // 強調符號直接移除（避免把一句話拆開），標題 / 引用 / 表格符號換成空白
        .replace(/[*_~`]+/g, "")
        .replace(/[#>|]+/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    return text.length > maxLength ? `${text.slice(0, maxLength).trimEnd()}…` : text;
}

/** 不希望被搜尋引擎收錄的頁面（後台、個人設定、登入、搜尋結果） */
export const NO_INDEX: Metadata["robots"] = { index: false, follow: false };

type PageMetadataInput = {
    /** 頁面標題（不含站名，由 layout 的 title.template 加上「| 百合坂」） */
    title?: string;
    description?: string;
    /** 站內路徑，作為 canonical 與 og:url */
    path: string;
    /** 分享圖；未提供時使用預設圖 */
    images?: { url: string; width?: number; height?: number; alt?: string }[];
    type?: "website" | "article" | "book";
    publishedTime?: string;
    modifiedTime?: string;
    noIndex?: boolean;
};

/**
 * 產生單一頁面的完整 metadata：canonical、Open Graph、Twitter card、robots。
 * 子頁面的 openGraph 會整個覆蓋父層，所以每頁都要完整產生，不能只填部分欄位。
 */
export function buildMetadata({
    title,
    description = site.description,
    path,
    images,
    type = "website",
    publishedTime,
    modifiedTime,
    noIndex = false,
}: PageMetadataInput): Metadata {
    const fullTitle = title ? `${title} | ${site.name}` : site.title;
    const ogImages = images && images.length > 0 ? images : [DEFAULT_OG_IMAGE];

    return {
        ...(title ? { title } : { title: { absolute: site.title } }),
        description,
        alternates: { canonical: path },
        openGraph: {
            title: fullTitle,
            description,
            url: path,
            siteName: site.name,
            locale: "zh_TW",
            // Open Graph 沒有 book 以外的書籍型別；article 才帶發布時間
            type: type === "article" ? "article" : type === "book" ? "book" : "website",
            images: ogImages,
            ...(type === "article" && publishedTime ? { publishedTime } : {}),
            ...(type === "article" && modifiedTime ? { modifiedTime } : {}),
        },
        twitter: {
            // 書籍封面是直式，用小卡；其他頁面用大圖
            card: type === "book" ? "summary" : "summary_large_image",
            title: fullTitle,
            description,
            images: ogImages.map((img) => img.url),
        },
        ...(noIndex ? { robots: NO_INDEX } : {}),
    };
}

// ────────────────────────────────────────────────
// JSON-LD 結構化資料
// ────────────────────────────────────────────────

type JsonLd = Record<string, unknown>;

/** 全站：WebSite（含站內搜尋）＋ Organization */
export function siteJsonLd(): JsonLd[] {
    return [
        {
            "@context": "https://schema.org",
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            name: site.name,
            alternateName: "Yurizaka",
            url: SITE_URL,
            description: site.description,
            inLanguage: "zh-Hant-TW",
            potentialAction: {
                "@type": "SearchAction",
                target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/explore?q={search_term_string}` },
                "query-input": "required name=search_term_string",
            },
        },
        {
            "@context": "https://schema.org",
            "@type": "Organization",
            "@id": `${SITE_URL}/#organization`,
            name: site.name,
            url: SITE_URL,
            logo: absoluteUrl("/logo.png"),
        },
    ];
}

/** 麵包屑：[{ name, path }]，最後一項為目前頁面 */
export function breadcrumbJsonLd(items: { name: string; path: string }[]): JsonLd {
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: items.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            item: absoluteUrl(item.path),
        })),
    };
}

export function articleJsonLd(article: {
    title: string;
    description: string;
    path: string;
    image?: string | null;
    datePublished?: string | null;
    dateModified?: string | null;
    section?: string | null;
}): JsonLd {
    return {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: article.title,
        description: article.description,
        url: absoluteUrl(article.path),
        mainEntityOfPage: absoluteUrl(article.path),
        image: absoluteUrl(article.image || DEFAULT_OG_IMAGE.url),
        ...(article.datePublished ? { datePublished: article.datePublished } : {}),
        ...(article.dateModified || article.datePublished ? { dateModified: article.dateModified || article.datePublished } : {}),
        ...(article.section ? { articleSection: article.section } : {}),
        inLanguage: "zh-Hant-TW",
        author: { "@id": `${SITE_URL}/#organization` },
        publisher: { "@id": `${SITE_URL}/#organization` },
    };
}

/**
 * 序列化 JSON-LD，跳脫 `<` 等字元，避免內容含有 `</script>` 時提前結束 script 標籤（XSS）。
 */
export function serializeJsonLd(data: JsonLd | JsonLd[]): string {
    return JSON.stringify(data)
        .replace(/</g, "\\u003c")
        .replace(/>/g, "\\u003e")
        .replace(/&/g, "\\u0026")
        // U+2028 / U+2029 在 JSON 合法但在 JS 字串中是換行，一併跳脫
        .replace(/[\u2028]/g, "\\u2028")
        .replace(/[\u2029]/g, "\\u2029");
}
