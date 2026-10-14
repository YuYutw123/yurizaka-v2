# 百合坂 v2 (Yurizaka v2)

百合坂 v2 是一個以 Next.js 15 App Router 所建構的全端網頁應用，專注於百合作品（書籍、文章）的推薦、收藏、評論與社群分享。

## 系統架構與技術棧

- **框架**: Next.js 15 (App Router)
- **語言**: TypeScript
- **樣式**: Tailwind CSS v4 + Mantine v8 (UI 元件庫) + Tabler Icons + Vanilla CSS Modules
- **資料庫**: Supabase (PostgreSQL)
- **登入驗證**: Supabase Auth (Google OAuth)
- **Markdown 引擎**: Remark / React Markdown，並自訂擴充語法 (Admonitions, Dropdowns, Spoilers 等)

---

## 主要功能模組

### 1. 首頁與探索 (Home & Explore)
- **首頁輪播圖 (Carousel)**: 首頁大圖輪播展示精選內容。
- **最新動態 (Feed)**: 即時展示最新的站內文章與活動列表。
- **公開書單分享**: 讓使用者可以探索由其他讀者建立的公開推薦書單。
- **最新評論串**: 在探索頁面即時查看站內最新產生的書籍與文章評論。

### 2. 作品列表 (Worklist)
- **收錄清單**: 支援以分頁方式瀏覽全站的書籍資料庫。
- **雙模式檢視**: 提供「網格模式 (Grid)」與「列表模式 (List)」無縫切換。
- **排序與篩選**: 支援依出版日、評分等欄位排序，並具備搜尋書名、作者與出版社的功能。
- **HoverCard 預覽**: 懸浮於書籍封面時，會自動彈出顯示該書籍的圖片與基本資訊。

### 3. 書單與收藏系統 (Bookmarks & User Lists)
- **加入收藏**: 任何登入的使用者皆可收藏喜愛的作品。
- **自訂書單**: 允許使用者將收藏的書籍分類至自訂的書單中，並為每本書加上個人備註 (Note)。
- **書單分享機制**:
  - 書單可設定為「公開」或「僅自己可見」。
  - 每個書單配有專屬的 `share_token`，可直接複製連結分享給其他人檢視。
- **共用書單檢視頁 (`/booklist/[token]`)**: 未登入的訪客也可以透過專屬連結查看公開的書單內容與版主備註。

### 4. 書籍詳情與評論 (Book Details & Ratings)
- **詳細資訊展示**: 顯示出版日期、出版社、作者、ISBN、版本、語言等多維度資訊。
- **評分與評論系統**:
  - 登入後可針對單一書籍給予星級評分與文字評論。
  - 即時計算並顯示全站平均評分與評分總數。

### 5. 文章與部落格系統 (Articles & Blog)
- **Markdown 渲染引擎**:
  - 支援文章標題自動產生目錄 (Table of Contents, TOC)，提供側邊欄導航。
  - **自訂擴充組件**:
    - `:::spoiler 劇透警告` (防雷遮罩)
    - `:::dropdown 展開詳細` (折疊面板)
    - `:::info`, `:::warning` 等 Admonition 提示區塊。
- **文章評論**: 每篇文章獨立的留言區。

### 6. 後台管理系統 (Dashboard)
- 權限管控：僅具備 Admin 權限的使用者可進入。
- **文章編輯器 (Article Composer)**: 線上 Markdown 文章撰寫、編輯、預覽及發布管理。
- **輪播圖管理 (Carousel Manager)**: 新增、預覽、編輯與排序首頁輪播圖設定。

---

## 其他特色與設計規範
- **集中式字串管理**: 所有的 UI 字串統一存放於 `src/lib/strings.ts`，方便日後維護與可能的多國語言擴充。
- **品牌色系 Token**: 全站以粉棕色 (Pink-Brown) 作為品牌主題色，客製化所有元件 (Button, Input, Badge) 樣式。
- **自訂 Loading 過場**: 使用自製的 RouteLoadingProvider 與 LoadingOverlay，讓 Next.js 頁面跳轉擁有平滑無縫的讀取體驗。

---

## 開發指令

| 指令 | 說明 |
|---|---|
| `pnpm dev` | 啟動開發伺服器 |
| `pnpm build` | 正式建置 |
| `pnpm typecheck` | TypeScript 型別檢查 |
| `pnpm lint` | ESLint |
| `pnpm test` / `pnpm test:watch` / `pnpm test:coverage` | Vitest 測試 |

GitHub Actions（`.github/workflows/ci.yml`）會在 push 到 `main` 與每個 PR 執行 typecheck、lint、test 與 build。

### Git hooks（Husky）

`pnpm install` 後自動啟用：

| Hook | 內容 |
|---|---|
| `pre-commit` | 對本次變更的檔案執行 ESLint 自動修正，並跑相關測試 |
| `commit-msg` | 檢查訊息格式 `<type>: <說明>`，例如 `feat: 新增圖片管理頁` |
| `pre-push` | 完整 typecheck 與全部測試 |
