# Table: tags

**說明：** 書籍標籤主表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 標籤 ID |
| name | text | NO | UK |  | UTF8 | default | 標籤字串內容 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| tags_pkey | id | PRIMARY KEY |
| tags_name_key | name | UNIQUE |

## 定義

```sql
CREATE TABLE public.tags (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  CONSTRAINT tags_pkey PRIMARY KEY (id)
);
```
