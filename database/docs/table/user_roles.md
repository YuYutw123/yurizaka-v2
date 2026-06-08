# Table: user_roles

**說明：** 使用者與角色關聯表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| user_id | uuid | NO | PK, FK |  |  |  | 使用者 ID |
| role_id | uuid | NO | PK, FK |  |  |  | 賦予角色 ID |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| user_roles_pkey | user_id, role_id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.user_roles (
  user_id uuid NOT NULL,
  role_id uuid NOT NULL,
  CONSTRAINT user_roles_pkey PRIMARY KEY (user_id, role_id),
  CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT user_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id)
);
```
