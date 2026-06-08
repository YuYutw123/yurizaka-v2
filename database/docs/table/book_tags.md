# Table: book_tags

**說明：** 書籍標籤關聯表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| book_id | uuid | NO | PK, FK |  |  |  | 書籍 ID |
| tag_id | uuid | NO | PK, FK |  |  |  | 標籤 ID |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| book_tags_pkey | book_id, tag_id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.book_tags (
  book_id uuid NOT NULL,
  tag_id uuid NOT NULL,
  CONSTRAINT book_tags_pkey PRIMARY KEY (book_id, tag_id),
  CONSTRAINT article_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id),
  CONSTRAINT book_tags_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books(id)
);
```
