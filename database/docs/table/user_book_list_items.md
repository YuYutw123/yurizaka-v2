# Table: user_book_list_items

**說明：** 自訂書單書籍關聯明細表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 關聯明細 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 加入時間 |
| list_id | uuid | NO | FK |  |  |  | 自訂書單 ID |
| user_book_id | uuid | NO | FK |  |  |  | 使用者藏書關聯 ID |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| user_book_list_items_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.user_book_list_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  list_id uuid NOT NULL,
  user_book_id uuid NOT NULL,
  CONSTRAINT user_book_list_items_pkey PRIMARY KEY (id),
  CONSTRAINT user_book_list_items_list_id_fkey FOREIGN KEY (list_id) REFERENCES public.user_book_lists(id),
  CONSTRAINT user_book_list_items_user_book_id_fkey FOREIGN KEY (user_book_id) REFERENCES public.user_books(id)
);
```
