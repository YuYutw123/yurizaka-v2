export type FeedItem = {
    category: string;
    date: string;
    title: string;
    slug: string | null;
    tags?: string[];
};

export type BookItem = {
    isbn: string | null;
    title: string;
    meta: string;
    description: string;
};

export type EventItem = {
    title: string;
    description: string;
    period: string;
    articleId?: string;
    article_slug?: string | null;
    slug?: string | null;
};

export type SortOption = string;
export type ViewMode = "grid" | "list";

export type HomeShowcaseData = {
    feedItems: FeedItem[];
    tags: string[];
    books: BookItem[];
    events: EventItem[];
};
