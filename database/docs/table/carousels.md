# Table: carousels

**說明：** 首頁輪播圖資料表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| id | uuid | NO | PK | gen_random_uuid() |  |  | 輪播圖 ID |
| created_at | timestamp with time zone | NO |  | now() |  |  | 建立時間 |
| updated_at | timestamp with time zone | NO |  | now() |  |  | 更新時間 |
| deleted_at | timestamp with time zone | YES |  |  |  |  | 刪除時間 |
| title | text | YES |  |  | UTF8 | default | 輪播圖標題 |
| image_url | text | YES |  |  | UTF8 | default | 圖片網址 |
| image_asset_id | uuid | YES | FK |  |  |  | 關聯媒體資源 ID |
| link_to | text | YES |  |  | UTF8 | default | 跳轉連結 |
| tags | ARRAY | YES |  |  |  |  | 標籤陣列 |
| sort_order | integer | YES |  |  |  |  | 排序值 |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| carousels_pkey | id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.carousels (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  title text,
  image_url text,
  image_asset_id uuid,
  link_to text,
  tags ARRAY,
  sort_order integer,
  CONSTRAINT carousels_pkey PRIMARY KEY (id),
  CONSTRAINT carousels_image_asset_id_fkey FOREIGN KEY (image_asset_id) REFERENCES public.assets(id)
);
```
