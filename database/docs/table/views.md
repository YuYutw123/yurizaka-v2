# Table: views

**說明：** 瀏覽紀錄表。`article_id` 有值是單篇文章的點閱；`article_id` 為 null 是一次「網站造訪」，頁尾的網站瀏覽人次＝起始值 31831＋這類列的數量（同一個瀏覽器 24 小時內只記一次）
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 點閱紀錄 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 瀏覽發生時間 |
| article_id | uuid | YES | FK |  |  |  | 點閱文章 ID（null 代表網站造訪） |
| user_id | uuid | YES | FK |  |  |  | 登入瀏覽者使用者 ID (未登入則為 null) |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| views_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.views (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  article_id uuid,
  user_id uuid,
  CONSTRAINT views_pkey PRIMARY KEY (id),
  CONSTRAINT views_article_id_fkey FOREIGN KEY (article_id) REFERENCES public.articles(id),
  CONSTRAINT views_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);
```
