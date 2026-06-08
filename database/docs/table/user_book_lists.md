# Table: user_book_lists

**說明：** 使用者自訂書單主表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 書單 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| updated_at | timestamp with time zone | NO |  | now() |  |  | 更新時間 |
| user_id | uuid | NO | FK |  |  |  | 擁有者使用者 ID |
| name | text | NO |  |  | UTF8 | default | 書單名稱 |
| description | text | YES |  |  | UTF8 | default | 書單說明備註 |
| share_token | text | YES | UK | gen_random_uuid() | UTF8 | default | 公開分享之 Token 碼 |
| is_public | boolean | NO |  | false |  |  | 是否公開分享 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| user_book_lists_pkey | id | PRIMARY KEY |
| user_book_lists_share_token_key | share_token | UNIQUE |

## 定義

```sql
CREATE TABLE public.user_book_lists (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  share_token text DEFAULT (gen_random_uuid())::text UNIQUE,
  is_public boolean NOT NULL DEFAULT false,
  CONSTRAINT user_book_lists_pkey PRIMARY KEY (id),
  CONSTRAINT user_book_lists_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);
```
