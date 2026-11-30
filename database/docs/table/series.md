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

## 應用程式約定

- `books.series_name`（系列名稱）與 `books.series_id` 必須同步：系列改名時，API 會一併更新該系列所有書的 `series_name`；書籍儲存時以 `ensureSeries()` 取得正式名稱與 id。
- `name` 的 UNIQUE 約束區分大小寫（`abc` 與 `ABC` 可並存）；應用程式（`seriesRepository` 的 `findByName`）以不分大小寫（`ilike`）比對，避免產生只差大小寫的重複系列。
- 刪除系列時不會刪書，API 會先把書的 `series_id`、`series_name` 清空，再刪除系列（稽核紀錄可還原）。
- 管理介面：後台「書籍管理 → 系列管理」，API 為 `/api/series`（admin / editor）。
