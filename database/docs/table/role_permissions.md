# Table: role_permissions

**說明：** 角色與權限對應關聯表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| role_id | uuid | NO | PK, FK |  |  |  | 角色 ID |
| permission_id | uuid | NO | PK, FK |  |  |  | 權限 ID |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| role_permissions_pkey | role_id, permission_id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.role_permissions (
  role_id uuid NOT NULL,
  permission_id uuid NOT NULL,
  CONSTRAINT role_permissions_pkey PRIMARY KEY (role_id, permission_id),
  CONSTRAINT role_permissions_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id),
  CONSTRAINT role_permissions_permission_id_fkey FOREIGN KEY (permission_id) REFERENCES public.permissions(id)
);
```
