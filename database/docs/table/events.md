# Table: events

**說明：** 活動事件資料表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 事件 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| updated_at | timestamp with time zone | NO |  | now() |  |  | 更新時間 |
| deleted_at | timestamp with time zone | YES |  |  |  |  | 刪除時間 |
| title | text | YES |  |  | UTF8 | default | 事件標題 |
| description | text | YES |  |  | UTF8 | default | 事件內容說明 |
| start_time | timestamp with time zone | YES |  |  |  |  | 開始時間 |
| end_time | timestamp with time zone | YES |  |  |  |  | 結束時間 |
| article_id | uuid | YES | FK |  |  |  | 關聯宣傳文章 ID |
| type | character varying | YES |  |  | UTF8 | default | 事件類型 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| events_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  title text,
  description text,
  start_time timestamp with time zone,
  end_time timestamp with time zone,
  article_id uuid,
  type character varying,
  CONSTRAINT events_pkey PRIMARY KEY (id),
  CONSTRAINT events_article_id_fkey FOREIGN KEY (article_id) REFERENCES public.articles(id)
);
```
