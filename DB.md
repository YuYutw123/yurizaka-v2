# 百合坂 v2 資料庫規格

此為百合坂 v2 的 Supabase PostgreSQL 資料庫綱要 (Schema)。

```sql
-- WARNING: This schema is for context only and is not meant to be run.
-- Table order and constraints may not be valid for execution.

CREATE TABLE public.article_categories (
  article_id uuid NOT NULL,
  category_id uuid NOT NULL,
  CONSTRAINT article_categories_pkey PRIMARY KEY (article_id, category_id),
  CONSTRAINT article_categories_article_id_fkey FOREIGN KEY (article_id) REFERENCES public.articles(id),
  CONSTRAINT article_categories_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id)
);
CREATE TABLE public.articles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  author_id uuid,
  title text,
  content text,
  type text,
  category_id uuid,
  slug character varying,
  status character varying DEFAULT 'draft'::character varying,
  thunbnail character varying DEFAULT ''::character varying,
  description text,
  CONSTRAINT articles_pkey PRIMARY KEY (id),
  CONSTRAINT articles_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.users(id),
  CONSTRAINT articles_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id)
);
CREATE TABLE public.assets (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  url text NOT NULL,
  alt text,
  mime_type text,
  size_bytes integer,
  CONSTRAINT assets_pkey PRIMARY KEY (id)
);
CREATE TABLE public.book_ratings (
  id uuid NOT NULL DEFAULT gen_random_uuid (),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone NULL,
  book_id uuid NOT NULL,
  user_id uuid NOT NULL,
  rating integer NOT NULL,
  comment text NULL,
  CONSTRAINT book_ratings_pkey PRIMARY KEY (id),
  CONSTRAINT book_ratings_book_id_user_id_key UNIQUE (book_id, user_id),
  CONSTRAINT book_ratings_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books (id) ON DELETE CASCADE,
  CONSTRAINT book_ratings_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users (id) ON DELETE CASCADE
) TABLESPACE pg_default;

CREATE INDEX IF NOT EXISTS idx_book_ratings_book_id ON public.book_ratings USING btree (book_id) TABLESPACE pg_default;

CREATE TRIGGER book_ratings_after_change
AFTER INSERT OR DELETE OR UPDATE ON public.book_ratings
FOR EACH ROW EXECUTE FUNCTION public.book_ratings_after_change();

CREATE TRIGGER set_updated_at_book_ratings
BEFORE UPDATE ON public.book_ratings
FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TABLE public.book_tags (
  book_id uuid NOT NULL,
  tag_id uuid NOT NULL,
  CONSTRAINT book_tags_pkey PRIMARY KEY (book_id, tag_id),
  CONSTRAINT article_tags_tag_id_fkey FOREIGN KEY (tag_id) REFERENCES public.tags(id),
  CONSTRAINT book_tags_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books(id)
);
CREATE TABLE public.books (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  title text,
  alt_titles ARRAY,
  author text,
  publisher text,
  publish_date date,
  publish_place text,
  language text,
  edition text,
  binding text,
  rating text,
  isbn text UNIQUE,
  image_url text,
  cover_asset_id uuid,
  status text,
  related_links ARRAY,
  rating_avg numeric NOT NULL DEFAULT 0,
  rating_count integer NOT NULL DEFAULT 0,
  description text,
  CONSTRAINT books_pkey PRIMARY KEY (id),
  CONSTRAINT books_cover_asset_id_fkey FOREIGN KEY (cover_asset_id) REFERENCES public.assets(id)
);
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
CREATE TABLE public.categories (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  CONSTRAINT categories_pkey PRIMARY KEY (id)
);
CREATE TABLE public.comments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  user_id uuid,
  article_id uuid,
  content text,
  CONSTRAINT comments_pkey PRIMARY KEY (id),
  CONSTRAINT comments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT comments_article_id_fkey FOREIGN KEY (article_id) REFERENCES public.articles(id)
);
CREATE TABLE public.events (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  deleted_at timestamp with time zone,
  title text,
  description text,
  start_time timestamp with time zone,
  end_time timestamp with time zone,
  article_id uuid,
  type character varying,
  CONSTRAINT events_pkey PRIMARY KEY (id),
  CONSTRAINT events_article_id_fkey FOREIGN KEY (article_id) REFERENCES public.articles(id)
);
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
CREATE TABLE public.permissions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  CONSTRAINT permissions_pkey PRIMARY KEY (id)
);
CREATE TABLE public.role_permissions (
  role_id uuid NOT NULL,
  permission_id uuid NOT NULL,
  CONSTRAINT role_permissions_pkey PRIMARY KEY (role_id, permission_id),
  CONSTRAINT role_permissions_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id),
  CONSTRAINT role_permissions_permission_id_fkey FOREIGN KEY (permission_id) REFERENCES public.permissions(id)
);
CREATE TABLE public.roles (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  CONSTRAINT roles_pkey PRIMARY KEY (id)
);
CREATE TABLE public.tags (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  CONSTRAINT tags_pkey PRIMARY KEY (id)
);
CREATE TABLE public.user_book_list_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  list_id uuid NOT NULL,
  user_book_id uuid NOT NULL,
  CONSTRAINT user_book_list_items_pkey PRIMARY KEY (id),
  CONSTRAINT user_book_list_items_list_id_fkey FOREIGN KEY (list_id) REFERENCES public.user_book_lists(id),
  CONSTRAINT user_book_list_items_user_book_id_fkey FOREIGN KEY (user_book_id) REFERENCES public.user_books(id)
);
CREATE TABLE public.user_book_lists (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  share_token text DEFAULT (gen_random_uuid())::text UNIQUE,
  is_public boolean NOT NULL DEFAULT false,
  CONSTRAINT user_book_lists_pkey PRIMARY KEY (id),
  CONSTRAINT user_book_lists_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);
CREATE TABLE public.user_books (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  user_id uuid NOT NULL,
  book_id uuid NOT NULL,
  note text,
  CONSTRAINT user_books_pkey PRIMARY KEY (id),
  CONSTRAINT user_books_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT user_books_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books(id)
);
CREATE TABLE public.user_roles (
  user_id uuid NOT NULL,
  role_id uuid NOT NULL,
  CONSTRAINT user_roles_pkey PRIMARY KEY (user_id, role_id),
  CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT user_roles_role_id_fkey FOREIGN KEY (role_id) REFERENCES public.roles(id)
);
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
CREATE TABLE public.views (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  article_id uuid,
  user_id uuid,
  CONSTRAINT views_pkey PRIMARY KEY (id),
  CONSTRAINT views_article_id_fkey FOREIGN KEY (article_id) REFERENCES public.articles(id),
  CONSTRAINT views_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id)
);
CREATE TABLE public.vote_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  vote_id uuid,
  item text,
  CONSTRAINT vote_items_pkey PRIMARY KEY (id),
  CONSTRAINT vote_items_vote_id_fkey FOREIGN KEY (vote_id) REFERENCES public.votes(id)
);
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
CREATE TABLE public.votes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  user_id uuid,
  vote_setting_id uuid,
  CONSTRAINT votes_pkey PRIMARY KEY (id),
  CONSTRAINT votes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.users(id),
  CONSTRAINT votes_vote_setting_id_fkey FOREIGN KEY (vote_setting_id) REFERENCES public.vote_settings(id)
);
CREATE TABLE public.types (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  name text NOT NULL UNIQUE,
  sort_order integer NOT NULL DEFAULT 0,
  columns jsonb,
  CONSTRAINT types_pkey PRIMARY KEY (id)
);
CREATE TABLE public.book_types (
  book_id uuid NOT NULL,
  type_id uuid NOT NULL,
  CONSTRAINT book_types_pkey PRIMARY KEY (book_id, type_id),
  CONSTRAINT book_types_book_id_fkey FOREIGN KEY (book_id) REFERENCES public.books(id) ON DELETE CASCADE,
  CONSTRAINT book_types_type_id_fkey FOREIGN KEY (type_id) REFERENCES public.types(id) ON DELETE CASCADE
);
```
