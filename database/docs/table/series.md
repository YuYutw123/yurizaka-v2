# Table: series

**說明：** 書籍系列表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 系列 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| name | text | NO | UK |  | UTF8 | default | 系列名稱 |
| description | text | YES |  |  | UTF8 | default | 系列描述 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| series_pkey | id | PRIMARY KEY |
| series_name_key | name | UNIQUE |

## 定義

```sql
CREATE TABLE public.series (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  name text NOT NULL,
  description text,
  CONSTRAINT series_pkey PRIMARY KEY (id),
  CONSTRAINT series_name_key UNIQUE (name)
) TABLESPACE pg_default;
```
