# Table: roles

**說明：** 角色定義表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 角色 ID |
| name | text | NO |  |  | UTF8 | default | 角色名稱 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| roles_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.roles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  CONSTRAINT roles_pkey PRIMARY KEY (id)
);
```
