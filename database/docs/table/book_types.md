# Table: book_types

**說明：** 書籍與類型多對多交叉關聯表
**Engine：** N/A
**字元集：** UTF8
**定序：** default

| 欄位名稱 | 型別 | Null | Key | Default | 字元集 | 定序 | 備註 |
|---|---|---|---|---|---|---|---|
| book_id | uuid | NO | PK, FK |  |  |  | 書籍 ID |
| type_id | uuid | NO | PK, FK |  |  |  | 類型 ID |

## 索引

| 索引名稱 | 欄位 | 類型 |
|---|---|---|
| book_types_pkey | book_id, type_id | PRIMARY KEY |

## 定義

```sql
CREATE TABLE public.book_types (
  book_id uuid NOT NULL,
  type_id uuid NOT NULL,
  CONSTRAINT book_types_pkey PRIMARY KEY (book_id, type_id),
  CONSTRAINT book_types_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books(id) ON DELETE CASCADE,
  CONSTRAINT book_types_type_id_fkey FOREIGN KEY (type_id) REFERENCES public.types(id) ON DELETE CASCADE
);
```
