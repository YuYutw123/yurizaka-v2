# Table: article_categories

**說明：** 文章與分類關聯表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| article_id | uuid | NO | PK, FK |  |  |  | 文章 ID |
| category_id | uuid | NO | PK, FK |  |  |  | 分類 ID |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| article_categories_pkey | article_id, category_id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.article_categories (
  article_id uuid NOT NULL,
  category_id uuid NOT NULL,
  CONSTRAINT article_categories_pkey PRIMARY KEY (article_id, category_id),
  CONSTRAINT article_categories_article_id_fkey FOREIGN KEY (article_id) REFERENCES public.articles(id),
  CONSTRAINT article_categories_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id)
);
```
