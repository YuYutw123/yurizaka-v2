export interface Article {
    id: string;
    slug: string;
    title: string;
    description: string;
    content: string;
    type: string | null;
    thumbnail: string | null;
    date: string;
    readTime: string | null;
    categoryId: string | null;
    category: string | null;
    status: "draft" | "published";
    password?: string | null;
    authorId?: string | null; // 文章作者 ID（writer 角色所有人）
}

export type ArticleInput = Omit<Article, "id" | "slug">;