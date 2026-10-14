# 百合坂 v2 程式碼整理計劃

> 盤點日期：2026-10-14
> 範圍：`yurizaka-v2/` 整個工作區（重點在 `v2/`）
> 現況：`tsc --noEmit` 0 錯誤；`eslint src` 共 71 個問題（8 error / 63 warning）；工作區有 5 個檔案尚未 commit。

---

## ✅ 進度（2026-10-14）

- [x] 刪除 `v1/`、`data/`（已移至垃圾桶）
- [x] 圖示統一為 Tabler（升級至 v3），移除 MUI / Emotion / FontAwesome 與其他 11 個未使用的套件
- [x] API 訊息集中到 `strings.ts` 的 `apiErrors` / `apiFallbacks`
- [x] 首頁 home-showcase 拆成各區塊獨立請求（`/api/home/feed`、`/api/home/recommended-books`），透過 `requestQueue` 依序載入
- [x] 元件搬移：`components/layout/`、`PostHero`、移除 `Client` 後綴
- [x] 大檔拆分：`settings/bookmarks`、`DashboardBookManager`、`DashboardUserManager`
- [x] 新增 `lint` / `typecheck` scripts，移除 `predeploy`
- [ ] 其餘項目（Phase 2 lint 歸零、Phase 4 auth 統一、Phase 5 色彩 token / 元件內中文字串）尚未處理

---

## 一、現況盤點

### A. 專案與資料夾層級（雜亂來源最大）

| # | 問題 | 位置 | 建議 |
|---|---|---|---|
| A1 | 根目錄不是 git repo，只有 `v2/` 有版控 | `yurizaka-v2/` | 決定 `v1/`、`data/` 的去留（見「待決定事項」） |
| A2 | `v1/` 舊版前後端（385 MB），含明文 `.env` | `v1/yurizaka-backend/.env`、`v1/yurizaka-frontend/.env` | 封存（壓縮後移出）或刪除；**先確認裡面的金鑰是否已作廢** |
| A3 | `data/` 有 MongoDB dump（bson）、mongodb 執行檔、一次性轉換 Python 腳本（134 MB） | `data/` | 遷移已完成就封存到 repo 外 |
| A4 | SQL 檔案四散在 5 個地方 | `data/*.sql`、`data/data/*.sql`、`v2/supabase.sql`、`v2/database/docs/table/*.md`、空的 `v2/supabase/`、根目錄 `supabase/.temp` | 統一為 `v2/supabase/migrations/`（Supabase CLI 標準結構）+ `v2/docs/database/` |
| A5 | 一次性腳本 `add_eslint_disable.mjs`：會把 `Record<string, unknown>` **改回 `any`** 並加上 eslint-disable，與規範正好相反 | `v2/add_eslint_disable.mjs` | 刪除 |
| A6 | 空檔或過時文件 | `v2/DB.md`（0 byte）、`src/types/global.d.ts`（0 byte）、`IMAGE_DOMAIN_SETUP.md` | 刪除空檔；部署文件移到 `docs/` |
| A7 | 規範文件有兩份，**內容已分歧** | `v2/AGENTS.md`（英文，有 §13 RWD、新 Hero 規則）vs `.agents/rules/agents.md`（中文，還是舊的 blur orbs 規則、少了 §13） | 只保留一份作為唯一來源，另一份改為引用 |
| A8 | 文件與實際版本不符 | AGENTS.md / README 寫 Mantine **v7**，`package.json` 實際是 **8.3.18** | 更新文件 |

### B. 工具鏈與設定

| # | 問題 | 建議 |
|---|---|---|
| B1 | 沒有 `lint` / `typecheck` / `format` scripts；`next.config.ts` 設定 `eslint.ignoreDuringBuilds: true` | 補上 scripts，整理完成後恢復 build 時跑 lint |
| B2 | `tsconfig.json` 的 include 指向不存在的 `src/lib/new-post.js`；`allowJs: true` 已無必要 | 移除 |
| B3 | Prettier 設定 4 空白，但部分檔案用 2 空白或 tab（例：`utils.ts` 的 `getEditionBadgeColor`、`home/Carousel.tsx`） | 全專案跑一次 `prettier --write`（**獨立一個 commit**，方便 review） |
| B4 | `package.json` 有疑似未使用的依賴 | 見下表 |
| B5 | `predeploy` + `gh-pages`：GitHub Pages 的遺留設定，實際部署在 Vercel | 移除 |
| B6 | `supabase` CLI 放在 `dependencies` | 移到 `devDependencies` |

**疑似未使用的依賴（在 `src/` 中 0 次引用）：**
`@mui/material`、`@emotion/react`、`@emotion/styled`、`aos`、`@types/aos`、`gray-matter`、`react-icons`、`remark-admonition`（已有自製 `lib/remarkAdmonition`）、`tailwindcss-animate`、`@fontsource/material-symbols-rounded`、`gh-pages`
> ⚠️ `@mui/icons-material` 需要 `@mui/material` + `@emotion` 作為 peer dependency。如果決定保留 MUI icons，這三個就不能移除。

### C. ESLint 現況（71 個）

| 規則 | 數量 | 位置 |
|---|---|---|
| `no-unused-vars` | 43 | 各處 |
| `@next/next/no-img-element` | 19 | `images.unoptimized: true`，可評估是否統一關閉此規則 |
| `prefer-const` ❌ | 4 | `booklists/page.tsx:50-51`、`api/book-lists/route.ts:28`、`api/explore/route.ts:20` |
| `ban-ts-comment` ❌ | 2 | `api/admin/users/[id]/route.ts:29,152` |
| `no-explicit-any` ❌ | 2 | `lib/auditLogger.ts:10-11` |
| `exhaustive-deps` | 1 | |

另外有 **22 個檔案** 使用 file-level `eslint-disable`（多為 `no-explicit-any`），`any` 總共 47 處。

### D. Code Convention 違規（對照 AGENTS.md）

| # | 規範 | 違規情況 |
|---|---|---|
| D1 | §4 禁止硬編碼中文 | 約 **190 行**、30 個檔案。前幾名：`settings/bookmarks/page.tsx`(26)、`home/HomeShowcase.tsx`(21)、`posts/Comment.tsx`(20)、`SharedBooklistClient.tsx`(17)、`posts/Toc.tsx`(10)、`lib/utils.ts`(timeAgo、edition badge)。API route 的錯誤訊息也有中文 |
| D2 | §2.1 禁用 `Client` 後綴 | `booklist/[token]/SharedBooklistClient.tsx`、`(main)/booklists/BooklistsClientControls.tsx` |
| D3 | §10 不放在 `components/` 根目錄 | `Footer.tsx`、`Navbar.tsx`、`Hero.tsx`、`SystemPage.tsx` |
| D4 | §3.1 品牌色 / 禁用不符品牌的顏色 | `globals.css` 定義了一組**藍色 `pale-*`** 主題，被 `Hero.tsx`、`PasswordForm.tsx`、`BookRatingsSection.tsx`、`markdown.module.css` 使用 |
| D5 | §3.5 使用設計 token | 品牌色全部是硬編碼 hex：`#f3d5e4`×148、`#6b5462`×111、`#2d1c26`×80、`#a48a99`×74…。還有文件沒列出的色：`#1e1220`×32、`#8c7382`×19、`#b86a94`、`#c9a8b8`、`#d63a7a` |
| D6 | §3.5 不用 inline style 設定靜態顏色 | `style={{` 共 66 處（需要逐一判斷，table minWidth 這類屬於合理用法） |
| D7 | §1 圖示以 Tabler 為主 | 實際混用 3 套：MUI Icons(13 個檔案) > Tabler(6) > FontAwesome(3) |
| D8 | §8 預設 Server Component | 5 個 `page.tsx` 整頁都是 `"use client"`：`settings/page`、`settings/bookmarks/page`(849 行)、`worklist/page`、`login/page`、`auth/callback/page` |
| D9 | §11 後台 CUD 必須寫 audit log | 缺少：`api/books/types/*`（新增/修改/刪除/排序）、`api/carousels/reorder`、`api/admin/booklists/[id]/hide` |
| D10 | `Hero.tsx` 寫死了外部預設圖片 URL | `posts/[slug]/page.tsx:133` → `https://yuyutw123.com/Gallery/image.jpg` 應改為設定值 |

### E. 架構雜亂點

| # | 問題 | 說明 |
|---|---|---|
| E1 | **驗證邏輯分散在 4 個地方** | `server/requireAuth.ts`（35 處使用）、`lib/jwt.ts`、`lib/auth.ts`，加上 3 個 route（`auth/me`、`articles`、`articles/[id]`）自己呼叫 `jwt.verify`。`JWT_SECRET` 的讀取與檢查重複寫了兩次 |
| E2 | `lib/auth.ts` 有死碼 | `ensureAdminExists()` 是 MariaDB 時期遺留的空函式 |
| E3 | **權限判斷散落各處** | 約 80 處直接比對字串 `role !== "admin"`、`role === "writer"`…，沒有集中的權限 helper |
| E4 | **API 回應格式不一致** | `{ error }` 74 次、`{ message }` 114 次、`{ success }` 8 次 |
| E5 | Repository 層只做了一半 | `lib/repositories/` 只有 article / carousel / category / home，books、book-lists、users、comments 都在 route 裡直接查 Supabase |
| E6 | `lib/typesHelper.ts` 名稱與內容不符 | 內容是 `syncBookTypes`（資料庫操作），應移到 repository |
| E7 | `lib/` 放了非 lib 的東西 | `useTOC.tsx` 是 hook；`remark*.tsx`、`getTextFromReactNode.tsx` 沒有 JSX 卻使用 `.tsx` 副檔名 |
| E8 | 型別宣告零散 | `types/` 有 `.ts` 與 `.d.ts` 混用；`posts.d.ts` 內含中文；`mdast.d.ts` / `mdast-util-directive.d.ts`（1 行）/ `remark-spoiler.d.ts` 可以合併 |
| E9 | 超大檔案 | `settings/bookmarks/page.tsx` 849 行、`DashboardBookManager.tsx` 748、`DashboardUserManager.tsx` 531、`strings.ts` 908 行 |

---

## 二、整理計劃（依風險由低到高排序）

每個 Phase 為獨立的 PR / commit 群組。每完成一個 Phase 都要跑：`pnpm typecheck && pnpm lint && pnpm build`，並手動點過主要頁面。

### Phase 0 — 準備（約 0.5 小時）
- [ ] 先 commit 或 stash 目前 5 個未提交的修改（bookmarks 相關）
- [ ] 開分支 `chore/cleanup`
- [ ] `package.json` 加上 scripts：`lint`、`typecheck`（`tsc --noEmit`）、`format`
- [ ] 記錄基準值：eslint 71 個問題、hex 色碼數量、硬編碼中文行數

### Phase 1 — 清除雜物（低風險，約 1 小時）
- [ ] 刪除 `add_eslint_disable.mjs`、`DB.md`、`src/types/global.d.ts`、`src/.DS_Store`
- [ ] 修正 `tsconfig.json`（移除 `new-post.js`、`allowJs`）
- [ ] 移除 `predeploy` script 與 `gh-pages`；把 `supabase` 移到 devDependencies
- [ ] 移除未使用的依賴（依照「待決定事項 Q2」的結論處理 MUI 相關套件）
- [ ] SQL 集中：`supabase.sql` + `data/**/*.sql` → `supabase/migrations/`；`database/docs/table` → `docs/database/`；`IMAGE_DOMAIN_SETUP.md` → `docs/`
- [ ] 處理 `v1/`、`data/`（依照 Q1 的結論）；**確認 v1 `.env` 裡的金鑰已作廢**

### Phase 2 — 格式化與 Lint 歸零（低風險，約 2 小時）
- [ ] `prettier --write src`（單獨一個 commit：`style: apply prettier`）
- [ ] 修正 8 個 eslint error（prefer-const、ts-comment、auditLogger 的 any）
- [ ] 清掉 43 個 unused vars
- [ ] `<img>`：決定改用 `next/image`，或在 eslint config 關閉此規則並註明原因
- [ ] 逐一檢查 22 個 file-level `eslint-disable`，能補型別就補（Supabase 可用 `supabase gen types` 產生 `Database` 型別，可以一次消掉大部分 `any`）
- [ ] 恢復 `next.config.ts` 在 build 時執行 eslint

### Phase 3 — 檔案搬移與命名（中風險，約 1 小時，只改 import）
- [ ] `components/Navbar.tsx`、`Footer.tsx` → `components/layout/`
- [ ] `components/Hero.tsx` → `components/posts/PostHero.tsx`（目前只有文章頁使用）
- [ ] `components/SystemPage.tsx` → `components/layout/SystemPage.tsx`
- [ ] `SharedBooklistClient.tsx` → `SharedBooklist.tsx`；`BooklistsClientControls.tsx` → `BooklistsControls.tsx`
- [ ] `lib/useTOC.tsx` → `hooks/useToc.ts`
- [ ] `lib/remark*.tsx` → `lib/markdown/remark*.ts`，`getTextFromReactNode` 一起搬過去
- [ ] `lib/typesHelper.ts` → `lib/repositories/bookTypeRepository.ts`
- [ ] `types/` 合併 markdown 相關的 `.d.ts`

### Phase 4 — 伺服器層統一（中高風險，約 4 小時）
- [ ] **Auth 統一**：建立 `src/server/auth/`
  - `jwt.ts`（唯一讀取 `JWT_SECRET` 的地方）
  - `requireAuth.ts`（沿用現有 API）
  - `permissions.ts`：`requireRole(user, ["admin","editor"])`、`can(user, "manage:books")`
  - 3 個手動 `jwt.verify` 的 route 改用 `requireAuth`
  - 刪除 `ensureAdminExists`
- [ ] **API 回應統一**：新增 `src/server/http.ts`，提供 `ok(data)`、`fail(status, message)`，統一回傳 `{ error: string }`（前端的讀取邏輯要一起修改，`grep "\.message"` 找出所有使用處）
- [ ] **Audit log 補齊**：`books/types/*`、`carousels/reorder`、`admin/booklists/[id]/hide`
- [ ] 把 `server/` 和 `lib/` 的分工寫進 AGENTS.md：`server/` 為 server-only（加上 `import "server-only"`），`lib/` 為兩端都能用的純函式

### Phase 5 — UI 規範落實（中風險、工作量最大，約 6–8 小時，可分批）
- [ ] **設計 Token**：在 `globals.css` 的 `@theme` 加入品牌色，例如
  `--color-brand-border: #f3d5e4`、`--color-brand-text: #2d1c26`、`--color-brand-muted: #6b5462`、`--color-brand-subtle: #a48a99`、`--color-brand-divider: #f9eef4`…
  再用 codemod 把 `border-[#f3d5e4]` 改成 `border-brand-border`（約 600 處，可以用 script 批次替換）
- [ ] 把 `#1e1220`、`#8c7382`、`#b86a94`、`#c9a8b8`、`#d63a7a` 判斷後併入 token 或改用既有 token
- [ ] **移除藍色 `pale-*` 主題**：`Hero`、`PasswordForm`、`BookRatingsSection`、`markdown.module.css` 改用品牌粉色
- [ ] **字串抽離**：依照中文行數由多到少處理，`strings.ts` 拆成 `lib/strings/{nav,books,dashboard,...}.ts` + `index.ts` re-export（不影響現有 import）
  - `timeAgo` / `getEditionBadgeColor` 內的中文也要移入 strings
  - API 錯誤訊息是否也抽離 → 見 Q3
- [ ] **圖示統一**：依照 Q2 的結論選一套，逐檔替換
- [ ] 檢查 66 處 `style={{`，靜態顏色改用 class

### Phase 6 — 拆分大檔與 Client 邊界（中風險，約 4–6 小時）
- [ ] `settings/bookmarks/page.tsx`（849 行）：改為 server page 抓資料 + 拆成 `BookmarkList`、`BooklistEditor`、`BooklistShareDialog` 等 client 元件
- [ ] `DashboardBookManager.tsx`（748 行）：拆出 table、filters、hooks（`useBookManager`）
- [ ] `DashboardUserManager.tsx`（531 行）：同上
- [ ] 其餘 4 個 `"use client"` 的 page 評估是否能改成 server 外殼 + client 子元件（login / auth callback 可維持現狀）
- [ ] 把剩下直接查 Supabase 的 route 逐步抽到 `repositories/`（books、bookLists、users、comments）

### Phase 7 — 文件收尾（約 1 小時）
- [ ] AGENTS.md 只保留一份（建議中文版為主，`.agents/rules/agents.md` 改為 symlink 或引用）
- [ ] 更新：Mantine v8、新的目錄結構（`layout/`、`hooks/`、`server/auth/`、`lib/markdown/`）、color token 名稱、API 回應格式、圖示庫選擇
- [ ] README 補上開發指令與 env 變數清單（建立 `.env.example`）

---

## 三、待決定事項

| # | 問題 | 建議 |
|---|---|---|
| Q1 | `v1/` 和 `data/` 要刪除、封存，還是納入版控？ | 壓縮成 zip 移到 repo 外備份後刪除；SQL 搬進 `v2/supabase/migrations` |
| Q2 | 圖示庫要統一成哪一套？ | **Tabler**（AGENTS.md 原本的規定，且與 Mantine 搭配較好）。若改用 MUI Icons（目前用量最多）就要保留 `@mui/material` + `@emotion` |
| Q3 | API 錯誤訊息要放進 `strings.ts` 嗎？ | 建議要，另外新增 `apiErrors` 區塊 |
| Q4 | `<img>` 要改用 `next/image` 嗎？ | 目前設定 `images.unoptimized`，可以先關閉 lint 規則，之後再評估 |

---

## 四、建議執行順序與預估

| Phase | 風險 | 預估 | 可否並行 |
|---|---|---|---|
| 0–2 | 低 | 3–4 小時 | 先做，作為後續基礎 |
| 3 | 中 | 1 小時 | 必須在 4/5/6 之前完成（避免搬移時發生衝突） |
| 4 | 中高 | 4 小時 | 可與 5 並行 |
| 5 | 中 | 6–8 小時 | 可依目錄分批 |
| 6 | 中 | 4–6 小時 | 在 5 之後做（拆檔時順便抽字串） |
| 7 | 低 | 1 小時 | 最後 |
