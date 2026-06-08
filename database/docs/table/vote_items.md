# Table: vote_items

**說明：** 投票選項明細表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 項目 ID |
| vote_id | uuid | YES | FK |  |  |  | 關聯投票設定 ID |
| item | text | YES |  |  | UTF8 | default | 選項文字描述 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| vote_items_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.vote_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  vote_id uuid,
  item text,
  CONSTRAINT vote_items_pkey PRIMARY KEY (id),
  CONSTRAINT vote_items_vote_id_fkey FOREIGN KEY (vote_id) REFERENCES public.votes(id)
);
```
