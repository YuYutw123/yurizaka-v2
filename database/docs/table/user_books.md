# Table: user_books

**說明：** 使用者收藏書籍(個人藏書)表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 個人藏書 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 加入收藏時間 |
| user_id | uuid | NO | FK |  |  |  | 使用者 ID |
| book_id | uuid | NO | FK |  |  |  | 收藏之書籍 ID |
| note | text | YES |  |  | UTF8 | default | 個人私密備註/閱讀紀錄 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| user_books_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.user_books (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  user_id uuid NOT NULL,
  book_id uuid NOT NULL,
  note text,
  CONSTRAINT user_books_pkey PRIMARY KEY (id),
  CONSTRAINT user_books_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT user_books_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books(id)
);
```
