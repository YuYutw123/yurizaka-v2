# Table: permissions

**說明：** 後台權限清單表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 權限 ID |
| name | text | NO |  |  | UTF8 | default | 權限區識別名稱 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| permissions_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.permissions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  CONSTRAINT permissions_pkey PRIMARY KEY (id)
);
```
