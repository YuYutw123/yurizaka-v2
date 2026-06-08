# Table: categories

**說明：** 分類主表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 分類 ID |
| name | text | NO |  |  | UTF8 | default | 分類名稱 |
| description | text | YES |  |  | UTF8 | default | 分類詳細說明 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| categories_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.categories (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  CONSTRAINT categories_pkey PRIMARY KEY (id)
);
```
