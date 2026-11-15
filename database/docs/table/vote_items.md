# Table: vote_items

**說明：** 選票項目明細表（一張選票 `votes` 選了哪些書，每本書一筆）
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 項目 ID |
| vote_id | uuid | YES | FK |  |  |  | 所屬選票 ID（`votes.id`） |
| item | text | YES |  |  | UTF8 | default | 所選書籍的 ID（`books.id`，以文字儲存） |
| note | text | YES |  |  | UTF8 | default | 投票者對這本書寫的備註（選填，最多 200 字；活動截止後匿名公開） |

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
  note text,
  CONSTRAINT vote_items_pkey PRIMARY KEY (id),
  CONSTRAINT vote_items_vote_id_fkey FOREIGN KEY (vote_id) REFERENCES public.votes(id)
);
```
