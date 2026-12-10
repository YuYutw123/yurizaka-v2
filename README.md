# 百合坂 v2 (Yurizaka v2)

[![CI](https://github.com/YuYutw123/yurizaka-v2/actions/workflows/ci.yml/badge.svg)](https://github.com/YuYutw123/yurizaka-v2/actions/workflows/ci.yml)

百合坂 v2 是以 Next.js 15 App Router 建構的全端網站，整合臺灣百合作品（書籍、文章）資訊，提供收藏、書單分享、評論與後台內容管理。

正式站：<https://yurizaka.com>

---

## 技術棧

| 層次 | 技術 |
|---|---|
| 框架 | Next.js 15（App Router）、React 19 |
| 語言 | TypeScript（strict） |
| 樣式 | Tailwind CSS v4 ＋ CSS Modules |
| UI 元件 | Mantine v8、Tabler Icons |
| 資料庫 / 驗證 / 檔案 | Supabase（PostgreSQL、Auth Google OAuth、Storage） |
| Markdown | react-markdown ＋ remark / rehype 自訂擴充 |
| 測試 | Vitest ＋ Testing Library |
| 部署 | Vercel |

---

## 快速開始

需求：Node.js 22 以上、pnpm 10（版本寫在 `package.json` 的 `packageManager`）。

```bash
pnpm install
```

```bash
cp .env.example .env.local
```

填好 `.env.local` 後啟動開發伺服器（<http://localhost:3000>）：

```bash
pnpm dev
```

### 環境變數

完整範本見 [`.env.example`](.env.example)。

| 變數 | 必填 | 說明 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | Supabase 專案網址 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | Supabase anon key（前端登入、頁尾在線人數的即時連線） |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | Supabase service role key（僅伺服器端使用） |
| `JWT_SECRET` | ✅ | 簽發後台登入 cookie 的密鑰 |
| `ADMIN_EMAIL` / `ADMIN_EMAILS` | ✅ | 允許以 Google 登入後台的 Email（多個以逗號分隔） |
| `NEXT_PUBLIC_SITE_URL` / `DOMAIN` | | 網站網址，用於 sitemap 與 metadata |
| `NEXT_PUBLIC_QUIZ_URL` | | 猜作品測驗站網址，預設 `https://quiz.yurizaka.com`，子網域設定見 [docs/QUIZ_SUBDOMAIN.md](docs/QUIZ_SUBDOMAIN.md) |
| `NEXT_PUBLIC_GTAG_ID` | | Google Analytics 4 測量 ID（`G-XXXXXXXXXX`）。只在正式環境載入，沒設定就完全不載入；後台、個人設定、登入頁不計入 |
| `SUPABASE_STORAGE_BUCKET` | | 圖片 bucket，預設 `article_images` |
| `IMAGE_PROXY_BASE_URL` | | 圖片代理網域（如 `https://img.yurizaka.com`） |
| `BASE_PATH` | | 部署在子路徑時使用 |

### 資料庫

資料表定義在 [`database/supabase.sql`](database/supabase.sql)，各表欄位說明在 [`database/docs/table/`](database/docs/table/)。

從舊版資料庫升級時，投票功能需要先補上兩個欄位，並把活動設定從 `description` 搬到 `config`：

```sql
ALTER TABLE public.vote_items ADD COLUMN note text;
ALTER TABLE public.vote_settings ADD COLUMN config text;

UPDATE public.vote_settings
SET config = split_part(description, E'\n', 1),
    description = NULLIF(btrim(substr(description, length(split_part(description, E'\n', 1)) + 2)), '')
WHERE config IS NULL
  AND description ~* '^\s*(type|votelimit|public|booktypes)\s*=';
```

頁尾的在線人數使用 Supabase Realtime，專案需要啟用 Realtime（預設已啟用）。

---

## 開發指令

| 指令 | 說明 |
|---|---|
| `pnpm dev` | 啟動開發伺服器（Turbopack） |
| `pnpm build` / `pnpm start` | 正式建置 / 啟動 |
| `pnpm typecheck` | TypeScript 型別檢查 |
| `pnpm lint` | ESLint |
| `pnpm test` | 執行一次所有測試 |
| `pnpm test:watch` | 監看模式 |
| `pnpm test:coverage` | 測試並產生覆蓋率報告 |

### 品質檢查

**Git hooks**（Husky，`pnpm install` 後自動啟用）：

| Hook | 內容 |
|---|---|
| `pre-commit` | 對本次變更的檔案執行 ESLint 自動修正，並跑相關測試 |
| `commit-msg` | 檢查訊息格式 `<type>: <說明>`，例如 `feat: 新增圖片管理頁`（type：feat、fix、refactor、style、docs、chore、test、ci、perf、build、revert） |
| `pre-push` | 完整 typecheck 與全部測試 |

**GitHub Actions**（[`.github/workflows/ci.yml`](.github/workflows/ci.yml)）：push 到 `main` 與每個 PR 會執行 typecheck → lint → test → build。

**測試**：測試檔 `*.test.ts(x)` 放在原始檔旁邊；資料庫一律以 `test/supabaseMock.ts` mock，不會連到真的 Supabase。

---

## 功能

### 前台

| 頁面 | 功能 |
|---|---|
| 首頁 `/` | 輪播圖；「資訊 / 公告 / 徵稿」動態各自分頁載入，與隨機推薦作品依序請求，不會同時發出 |
| 作品列表 `/worklist` | 依類型分頁瀏覽、搜尋書名 / 作者 / 出版社、排序、網格 / 列表切換、封面預覽；從其他頁面回來時會還原搜尋條件 |
| 書籍詳情 `/books/[isbn]` | 出版資訊、系列作品、評分與評論 |
| 探索 `/explore` | 全站搜尋（書籍、文章）、投票活動、公開書單、最新評論 |
| 投票活動 `/votes/[短代碼]` | 登入後從站內書籍挑選作品投票並留言；截止後公開排行與留言 |
| 公開書單 `/explore/booklists`、`/booklist/[token]` | 瀏覽讀者分享的書單（訪客也能看） |
| 文章 `/posts/[slug]` | Markdown 文章、目錄、留言 |

**收藏與書單**（登入後）：
- 收藏時可直接選擇要放進哪些收藏夾，也能當場新增；已收藏的書可再次打開調整收藏夾或取消收藏。
- 「我的收藏」`/settings/bookmarks`：管理書單、備註、公開分享連結，並可一鍵回到作品列表（會還原上次的搜尋條件與頁碼）。

**投票活動**：
- 活動期間，登入的使用者可以搜尋或依書籍分類瀏覽站內作品，選出不超過活動上限的本數，每本可寫一段留言（選填，最多 200 字）。每人每個活動只能投一次，送出後不可修改。
- 活動可以限制只有特定書籍分類的作品能被投票，也可以設為不公開（只有管理員看得到）。
- 結果與留言在截止後才公開，留言匿名顯示；可切換列表與格狀檢視。
- 網址使用活動 ID 的前 8 碼（例如 `/votes/73137CE8`）。

**頁尾統計**：
- 網站瀏覽人次：從 31831 起算，同一個瀏覽器 24 小時內只計算一次，不計入爬蟲。起始值在 `src/lib/siteStats.ts`。
- 在線人數：目前開著網站的訪客數，同一個瀏覽器開多個分頁只算一人；即時服務連不上時不顯示。

**Markdown 擴充語法**：`:::spoiler`（防雷）、`:::dropdown`（折疊）、`:::info` / `:::warning` 等提示區塊、自動產生目錄。

### 後台 `/dashboard`

| 功能 | admin | editor / author | writer |
|---|:-:|:-:|:-:|
| 書籍管理（含分類與欄位設定、拖曳排序） | ✅ | ✅ | |
| 文章管理（Markdown 編輯、預覽、文章圖片管理） | ✅ | ✅ | 僅自己的文章 |
| 輪播管理 | ✅ | ✅ | |
| 使用者與內容管理（權限、停權、留言、公開書單） | ✅ | | |
| 系統頁面（關於 / 隱私 / 條款） | ✅ | | |
| 投票活動（建立、設定、留言管理、刪除） | ✅ | | |
| 圖片管理 | ✅ | | |
| 系統日誌（含還原） | ✅ | | |

一般使用者（viewer）只能使用收藏與個人設定。

- **文章圖片管理**：文章編輯頁下方列出內文與縮圖使用的圖片，以及上傳到該文章資料夾但未使用的圖片，可插入內文、設為縮圖、上傳、刪除。
- **圖片管理**：列出 Storage 中所有圖片，標示被哪些文章 / 輪播 / 書籍使用（含已刪除的資料），可依資料夾與使用狀態篩選，刪除會永久移除檔案。
- **投票活動**：設定活動名稱、說明、每人可選幾本、可投票的書籍分類、開始與截止時間（台灣時間）、是否公開。可查看每個活動的留言並逐則移除（選票本身不受影響）。刪除活動會連同選票與留言一起刪除，從系統日誌還原時會一併恢復。
- **稽核日誌**：後台所有新增 / 修改 / 刪除都會寫入 `logs`，可從系統日誌還原（Storage 檔案刪除除外）。

### 圖片 Storage 資料夾

```
articles/{文章 id}/      文章內文與縮圖
carousels/{年}/{月}/     輪播圖
books/{年}/{月}/         書籍封面
misc/{年}/{月}/          其他
posts/{年}/{月}/         舊版上傳（保留，不再新增）
```

---

## 專案結構

```
src/
├── app/                 Next.js 路由
│   ├── (main)/          前台頁面
│   ├── api/             API Routes
│   ├── dashboard/       後台
│   ├── settings/        個人設定、我的收藏
│   ├── booklist/        公開書單分享頁
│   └── auth/、login/    登入流程
├── components/
│   ├── ui/              通用元件（PageHero、EmptyState、BookCoverPlaceholder、RunningLoader…）
│   ├── layout/          Navbar、Footer、SiteStats（頁尾統計）、SystemPage
│   ├── home/            首頁（showcase/ 為各動態區塊）
│   ├── books/、bookmarks/、posts/
│   ├── votes/           投票活動（卡片、投票區、結果、留言）
│   ├── dashboard/       後台（books/、users/、images/、articles/、votes/ 為子元件）
│   ├── providers/       Mantine 主題、對話框
│   └── utils/           路由 / 後台載入狀態
├── hooks/               共用 hooks
├── lib/
│   ├── strings.ts       所有 UI 與 API 文字
│   ├── repositories/    資料存取層
│   └── …                純函式工具（utils、storagePaths、requestQueue、voteConfig、siteStats…）
├── server/              僅限伺服器端（登入驗證、權限）
├── styles/              globals.css（品牌色 token）、Markdown 樣式
└── types/
test/                    測試共用工具（Supabase mock）
```

---

## 開發規範

完整規範見 [AGENTS.md](AGENTS.md)，重點：

- **文字**：畫面上的文字一律放在 `src/lib/strings.ts`，元件內不寫死中文；API 回應訊息放在 `apiErrors`。
- **樣式**：使用品牌色 token（`brand-border`、`brand-text`…）；卡片圓角 16px（`rounded-2xl`），卡片內的控制項 8px（`rounded-lg`）。
- **元件**：圖示只用 Tabler；沒有封面時一律使用 `<BookCoverPlaceholder>`；載入中使用 `<RunningLoader>`（跑跑跑…）。
- **後台操作**：所有新增 / 修改 / 刪除都必須呼叫 `writeAuditLog`。
- **元件大小**：單一元件盡量控制在 300 行內，資料與 API 呼叫放進 `useXxx` hook。
- **Commit**：`<type>: <說明>`，例如 `fix: 修正作品列表分頁`。
