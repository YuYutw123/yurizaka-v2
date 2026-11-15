export type AdminUser = {
    id: string;
    created_at: string;
    username: string;
    email: string;
    is_suspended: boolean;
    role: string;
    comment_count: number;
    public_booklist_count: number;
};

export type AdminComment = {
    id: string;
    content: string;
    created_at: string;
    user_id: string;
    username: string;
    user_suspended: boolean;
    type: "article" | "book";
    target_id: string;
    target_title: string;
    target_slug: string | null;
};

export type AdminBooklist = {
    id: string;
    name: string;
    description: string;
    created_at: string;
    user_id: string;
    username: string;
    user_suspended: boolean;
};

export const PAGE_LIMIT = 20;
export const PAGE_SIZE_OPTIONS = [20, 50, 100];
export const DEFAULT_SORT = "created_at_desc";
