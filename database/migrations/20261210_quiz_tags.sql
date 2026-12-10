-- 猜作品測驗用的欄位。可重複執行（IF NOT EXISTS）。
-- 在 Supabase SQL Editor 執行，不需要停機。

-- 1. 作品的原作首刊日期（books.publish_date 是台灣出版日期，兩者不同）
--    只有台灣代理作品會填，原創作品留空。
alter table public.books
  add column if not exists original_publish_date date;

comment on column public.books.original_publish_date is '原作首刊日期（台版日期請見 publish_date）；原創作品為空';

-- 2. 標籤的分類與測驗問法
--    category：標籤所屬分類（感情關係、外貌、題材…），方便整理與後台篩選
--    question：測驗中顯示的完整問句；為空表示這個標籤不用於測驗
alter table public.tags
  add column if not exists category text,
  add column if not exists question text;

comment on column public.tags.category is '標籤分類（見 docs/TAG_VOCABULARY.md）';
comment on column public.tags.question is '測驗問句（是非題）；為空則不用於測驗';
