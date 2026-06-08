# Table: comments

**說明：** 文章評論/留言表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 留言 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| updated_at | timestamp with time zone | NO |  | now() |  |  | 更新時間 |
| deleted_at | timestamp with time zone | YES |  |  |  |  | 刪除時間 |
| user_id | uuid | YES | FK |  |  |  | 發表使用者 ID |
| article_id | uuid | YES | FK |  |  |  | 關聯文章 ID |
| content | text | YES |  |  | UTF8 | default | 留言內文 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| comments_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.comments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  user_id uuid,
  article_id uuid,
  content text,
  CONSTRAINT comments_pkey PRIMARY KEY (id),
  CONSTRAINT comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT comments_article_id_fkey FOREIGN KEY (article_id) REFERENCES public.articles(id)
);
```
