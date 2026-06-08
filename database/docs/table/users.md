# Table: users

**說明：** 使用者帳號主表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 使用者 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 註冊時間 |
| updated_at | timestamp with time zone | NO |  | now() |  |  | 最後更新時間 |
| deleted_at | timestamp with time zone | YES |  |  |  |  | 軟刪除標記時間 |
| username | text | YES |  |  | UTF8 | default | 暱稱/帳號名稱 |
| email | text | NO | UK |  | UTF8 | default | 登入電子郵件 |
| password_hash | text | YES |  |  | UTF8 | default | 密碼 bcrypt 雜湊值 |
| is_admin | boolean | NO |  | false |  |  | 是否為超級管理員 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| users_pkey | id | PRIMARY KEY |
| users_email_key | email | UNIQUE |

## 定義

```sql
CREATE TABLE public.users (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  username text,
  email text NOT NULL UNIQUE,
  password_hash text,
  is_admin boolean NOT NULL DEFAULT false,
  CONSTRAINT users_pkey PRIMARY KEY (id)
);
```
