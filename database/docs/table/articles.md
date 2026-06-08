# Table: articles

**說明：** 文章資料表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 文章 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| updated_at | timestamp with time zone | NO |  | now() |  |  | 更新時間 |
| deleted_at | timestamp with time zone | YES |  |  |  |  | 刪除時間 |
| author_id | uuid | YES | FK |  |  |  | 作者 ID |
| title | text | YES |  |  | UTF8 | default | 文章標題 |
| content | text | YES |  |  | UTF8 | default | 文章內容 |
| type | text | YES |  |  | UTF8 | default | 文章類型 |
| category_id | uuid | YES | FK |  |  |  | 分類 ID |
| slug | character varying | YES |  |  | UTF8 | default | 網址別名 (Slug) |
| status | character varying | YES |  | 'draft' | UTF8 | default | 發布狀態 |
| thunbnail | character varying | YES |  | '' | UTF8 | default | 縮圖網址 (欄位名為原始拼寫 thunbnail) |
| description | text | YES |  |  | UTF8 | default | 簡介說明 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| articles_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.articles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  author_id uuid,
  title text,
  content text,
  type text,
  category_id uuid,
  slug character varying,
  status character varying DEFAULT 'draft'::character varying,
  thunbnail character varying DEFAULT ''::character varying,
  description text,
  CONSTRAINT articles_pkey PRIMARY KEY (id),
  CONSTRAINT articles_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id),
  CONSTRAINT articles_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id)
);
```
