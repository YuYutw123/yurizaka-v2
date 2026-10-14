export interface BookmarkedBook {
    userBookId: string;
    id: string;
    title: string;
    isbn: string;
    imageUrl: string | null;
    author: string | null;
    bookmarkedAt: string;
    note: string;
    listIds: string[];
    listNames: string[];
}

export interface BookList {
    id: string;
    name: string;
    description: string | null;
    is_public: boolean;
    share_token: string;
    share_slug: string;
    book_count: number;
}

/** "all"：全部收藏；"uncategorized"：未加入書單；其餘為書單 id */
export type ActiveListId = "all" | "uncategorized" | (string & {});
