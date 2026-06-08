# Table: book_ratings

**說明：** 書籍評分留言表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 評分 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| updated_at | timestamp with time zone | NO |  | now() |  |  | 更新時間 |
| deleted_at | timestamp with time zone | YES |  |  |  |  | 刪除時間 |
| book_id | uuid | NO | FK, UK |  |  |  | 書籍 ID |
| user_id | uuid | NO | FK, UK |  |  |  | 使用者 ID |
| rating | integer | NO |  |  |  |  | 評分分數 |
| comment | text | YES |  |  | UTF8 | default | 評價內容 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| book_ratings_pkey | id | PRIMARY KEY |
| book_ratings_book_id_user_id_key | book_id, user_id | UNIQUE |
| idx_book_ratings_book_id | book_id | INDEX |

## 定義

```sql
CREATE TABLE public.book_ratings (
  id uuid NOT NULL DEFAULT gen_random_uuid (),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone NULL,
  book_id uuid NOT NULL,
  user_id uuid NOT NULL,
  rating integer NOT NULL,
  comment text NULL,
  CONSTRAINT book_ratings_pkey PRIMARY KEY (id),
  CONSTRAINT book_ratings_book_id_user_id_key UNIQUE (book_id, user_id),
  CONSTRAINT book_ratings_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books (id) ON DELETE CASCADE,
  CONSTRAINT book_ratings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
) TABLESPACE pg_default;
```
