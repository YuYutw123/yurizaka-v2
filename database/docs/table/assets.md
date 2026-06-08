# Table: assets

**說明：** 媒體資源表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 資源 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| url | text | NO |  |  | UTF8 | default | 媒體資源網址 |
| alt | text | YES |  |  | UTF8 | default | 替代文字 |
| mime_type | text | YES |  |  | UTF8 | default | MIME 類型 |
| size_bytes | integer | YES |  |  |  |  | 檔案大小 (Bytes) |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| assets_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.assets (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  url text NOT NULL,
  alt text,
  mime_type text,
  size_bytes integer,
  CONSTRAINT assets_pkey PRIMARY KEY (id)
);
```
