# Table: votes

**說明：** 選票表（每位使用者在每個投票活動一張，所選書籍記錄在 `vote_items`）
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 投票明細 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 投票登記時間 |
| user_id | uuid | YES | FK |  |  |  | 投票者使用者 ID |
| vote_setting_id | uuid | YES | FK |  |  |  | 對應之投票活動 ID |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| votes_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.votes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  user_id uuid,
  vote_setting_id uuid,
  CONSTRAINT votes_pkey PRIMARY KEY (id),
  CONSTRAINT votes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT votes_vote_setting_id_fkey FOREIGN KEY (vote_setting_id) REFERENCES public.vote_settings(id)
);
```
