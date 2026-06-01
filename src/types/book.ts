export type BookRecord = {
    id?: string;
    isbn: string | null;
    title: string | null;
    author: string | null;
    publisher: string | null;
    edition: string | null;
    types?: { id?: string; name: string }[] | string[];
    publish_date: string | null;
    image_url: string | null;
    publish_place?: string | null;
    language?: string | null;
    binding?: string | null;
    rating?: string | null;
    status?: string | null;
    description?: string | null;
    alt_titles?: string[];
    created_at?: string;
    updated_at?: string;
};

export type SortOption = "relevance" | "title-asc" | "title-desc" | "author-asc" | "author-desc" | "publisher-asc" | "publisher-desc" | "publish-date-asc" | "publish-date-desc";

export type TypeCount = {
    id?: string;
    type: string;
    count: number;
    columns?: { key: string; label: string }[] | null;
    sort_order?: number;
};