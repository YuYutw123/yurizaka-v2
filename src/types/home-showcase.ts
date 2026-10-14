export type FeedItem = {
    category: string;
    date: string;
    title: string;
    slug: string | null;
};

export type FeedPage = {
    items: FeedItem[];
    total: number;
};

export type BookItem = {
    isbn: string | null;
    title: string;
    meta: string;
    description: string;
};
