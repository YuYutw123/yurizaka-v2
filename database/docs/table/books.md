# Table: books

**說明：** 書籍主表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 書籍 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| updated_at | timestamp with time zone | NO |  | now() |  |  | 更新時間 |
| deleted_at | timestamp with time zone | YES |  |  |  |  | 刪除時間 |
| title | text | YES |  |  | UTF8 | default | 書籍標題 |
| alt_titles | ARRAY | YES |  |  |  |  | 別名/其他名稱 |
| author | text | YES |  |  | UTF8 | default | 作者 |
| publisher | text | YES |  |  | UTF8 | default | 出版社 |
| publish_date | date | YES |  |  |  |  | 出版日期 |
| publish_place | text | YES |  |  | UTF8 | default | 出版地 |
| language | text | YES |  |  | UTF8 | default | 語言 |
| edition | text | YES |  |  | UTF8 | default | 版本/冊數 |
| binding | text | YES |  |  | UTF8 | default | 裝訂方式 |
| rating | text | YES |  |  | UTF8 | default | 級別分級 |
| isbn | text | YES | UK |  | UTF8 | default | ISBN 國際標準書號 |
| image_url | text | YES |  |  | UTF8 | default | 封面圖片 URL |
| cover_asset_id | uuid | YES | FK |  |  |  | 封面資源 ID |
| status | text | YES |  |  | UTF8 | default | 狀態 |
| related_links | jsonb | YES |  |  |  |  | 相關連結資訊 |
| rating_avg | numeric | NO |  | 0 |  |  | 平均評分 |
| rating_count | integer | NO |  | 0 |  |  | 總評分人數 |
| description | text | YES |  |  | UTF8 | default | 書籍簡介 |
| series_name | text | YES |  |  | UTF8 | default | 系列名稱（舊版或兼容用） |
| series_comment | text | YES |  |  | UTF8 | default | 系列備註 |
| series_id | uuid | YES | FK |  |  |  | 系列 ID (關聯至 series 表) |
| original_publish_date | date | YES |  |  |  |  | 原作首刊日期（台版日期見 publish_date）；原創作品為空 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| books_pkey | id | PRIMARY KEY |
| books_isbn_key | isbn | UNIQUE |

## 定義

```sql
CREATE TABLE public.books (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  title text,
  alt_titles ARRAY,
  author text,
  publisher text,
  publish_date date,
  publish_place text,
  language text,
  edition text,
  binding text,
  rating text,
  isbn text UNIQUE,
  image_url text,
  cover_asset_id uuid,
  status text,
  related_links jsonb,
  rating_avg numeric NOT NULL DEFAULT 0,
  rating_count integer NOT NULL DEFAULT 0,
  description text,
  series_name text,
  series_comment text,
  series_id uuid,
  original_publish_date date,
  CONSTRAINT books_pkey PRIMARY KEY (id),
  CONSTRAINT books_cover_asset_id_fkey FOREIGN KEY (cover_asset_id) REFERENCES public.assets(id),
  CONSTRAINT books_series_id_fkey FOREIGN KEY (series_id) REFERENCES public.series(id)
);
```
