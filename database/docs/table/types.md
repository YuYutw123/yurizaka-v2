# Table: types

**說明：** 書籍作品分類/載體類型表 (如：漫畫、輕小說)
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 類型 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| name | text | NO | UK |  | UTF8 | default | 類型名稱 |
| sort_order | integer | NO |  | 0 |  |  | 前台顯示排序排序號 |
| columns | jsonb | YES |  |  |  |  | 前台列表表格自訂顯示之欄位設定 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| types_pkey | id | PRIMARY KEY |
| types_name_key | name | UNIQUE |

## 定義

```sql
CREATE TABLE public.types (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  name text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  columns jsonb,
  CONSTRAINT types_pkey PRIMARY KEY (id)
);
```
