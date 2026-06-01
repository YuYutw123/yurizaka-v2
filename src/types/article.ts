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
    tags: string[];
    status: "draft" | "published";
    password?: string | null; // 新增密碼欄位
}

export type ArticleInput = Omit<Article, "id" | "slug">;