# Table: vote_settings

**說明：** 投票活動主設定表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 設定 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| updated_at | timestamp with time zone | NO |  | now() |  |  | 更新時間 |
| title | text | YES |  |  | UTF8 | default | 投票活動標題 |
| description | text | YES |  |  | UTF8 | default | 活動設定與說明。設定以 `key=value` 寫成一行、逗號分隔，例如 `type=vote, voteLimit=3`（`voteLimit`：每人最多可選幾本，未設定為 1；`public=false`：不公開，只有管理員看得到，未設定為公開；`bookTypes=<分類 ID>|<分類 ID>`：只有屬於這些書籍分類（`types.id`）的作品可以被投票，未設定為不限）；其餘各行為顯示在活動頁的說明文字 |
| start_time | timestamp with time zone | YES |  |  |  |  | 活動開始時間 |
| end_time | timestamp with time zone | YES |  |  |  |  | 活動截止時間 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| vote_settings_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.vote_settings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  title text,
  description text,
  start_time timestamp with time zone,
  end_time timestamp with time zone,
  CONSTRAINT vote_settings_pkey PRIMARY KEY (id)
);
```
