# Table: logs

**說明：** 後台管理 CUD 稽核紀錄表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 日誌 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 記錄時間 |
| user_id | uuid | YES | FK |  |  |  | 操作管理員 ID |
| action_type | text | YES |  |  | UTF8 | default | 操作類型 (CREATE/UPDATE/DELETE) |
| target_id | uuid | YES |  |  |  |  | 受影響之目標資料 ID |
| target_type | text | YES |  |  | UTF8 | default | 目標資料模組名稱 |
| before_data | jsonb | YES |  |  |  |  | 變更前完整資料 (Rollback 用) |
| after_data | jsonb | YES |  |  |  |  | 變更後完整資料 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| logs_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  user_id uuid,
  action_type text,
  target_id uuid,
  target_type text,
  before_data jsonb,
  after_data jsonb,
  CONSTRAINT logs_pkey PRIMARY KEY (id),
  CONSTRAINT logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);
```
