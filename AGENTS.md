# AGENTS.md — 百合坂 v2 開發規範

> 本文件為 AI Agent 協助開發時的強制遵循規範。  
> 所有元件建立、修改、重構都應嚴格依照此文件執行。

---

## 1. 技術棧概覽

| 層次 | 技術 |
|---|---|
| Framework | Next.js 15 App Router |
| 語言 | TypeScript（嚴格模式） |
| 樣式 | Tailwind CSS v4 + Vanilla CSS（搭配使用） |
| UI Library | Mantine v7（僅 UI 元件；圖示用 Tabler Icons） |
| 圖示補充 | Material UI Icons（`@mui/icons-material`） |
| 資料庫 | Supabase（PostgreSQL） |
| 字串管理 | 集中於 `src/lib/strings.ts` |

---

## 2. 元件命名規則

### 2.1 檔案命名

| 類型 | 格式 | 例子 |
|---|---|---|
| **頁面元件** | `PascalCase` + `Page` 後綴 | `WorklistPage`, `ExplorePage` |
| **Feature 元件** | 功能區域 + 名詞（無後綴） | `WorklistBooks`, `WorklistToolbar`, `TypeTabs` |
| **通用 UI 元件** | 語意名詞，放在 `components/ui/` | `PageHero`, `EmptyState`, `ViewToggle` |
| **Dashboard 元件** | `Dashboard` 前綴 | `DashboardShell`, `DashboardBlogManager` |
| **Loading/Route 工具** | 功能描述式 | `RouteLoadingProvider`, `DashboardLoadingViewport` |
| **Server Components** | 無後綴（預設為 server） | `BookDetailPage`, `SystemPage` |
| **Client Components** | 無 `Client` 後綴（`"use client"` directive 已表明） | `WorklistBooks`, `BookRatingsSection` |

> ⚠️ 例外：`SharedBooklistClient.tsx` 有歷史遺留的 `Client` 後綴，新建元件**不應**仿照此模式。

### 2.2 元件資料夾結構

```
src/
├── app/                        # Next.js App Router 路由
│   ├── (main)/                 # 公開前台路由
│   ├── api/                    # API Routes
│   ├── auth/                   # OAuth callback
│   ├── booklist/               # 公開書單分享
│   ├── dashboard/              # 後台管理
│   ├── login/                  # 登入
│   └── settings/               # 個人設定
├── components/
│   ├── ui/                     # ← 純 UI、無業務邏輯的通用元件
│   ├── books/                  # 書籍相關元件
│   ├── dashboard/              # 後台管理元件
│   ├── home/                   # 首頁元件
│   ├── posts/                  # 文章相關元件
│   ├── utils/                  # 路由/Loading 工具元件
│   └── providers/              # Context Providers
├── lib/
│   ├── strings.ts              # ← 所有 UI 字串，必須集中在此
│   ├── utils.ts                # ← 純函式（formatDate、timeAgo 等）
│   └── repositories/           # 資料存取層
├── styles/
│   ├── globals.css             # 全站基礎樣式與 @theme 設計 token
│   ├── markdown.module.css     # Markdown 渲染樣式（CSS Module）
│   └── admonition.module.css   # Admonition block 樣式（CSS Module）
└── types/                      # 全域 TypeScript 型別
```

---

## 3. CSS 樣式規則

### 3.1 主題設計 Token（Design Tokens）

本專案的**品牌色系**為「粉棕（Pink-Brown）」：

| Token | 值 | 用途 |
|---|---|---|
| 頁面背景 | `#fff6fb` / `bg-gradient-to-b from-[#fff6fb] to-white` | 所有公開頁面背景 |
| 邊框色 | `#f3d5e4` | 卡片、分隔線、輸入框邊框 |
| 主文字 | `#2d1c26` | 標題、主要文字 |
| 次要文字 | `#6b5462` | 說明文字、meta 資訊 |
| 淡化文字 | `#a48a99` | placeholder、時間戳、輔助說明 |
| 超淡分隔 | `#f9eef4` | 表格行分隔線 |
| 強調粉紅 | `#f472b6` / `#db2777` | hover 狀態、互動元素 |
| 主按鈕粉 | `#ec4899` | active tab、分頁選中 |

> ⚠️ 禁止使用純紅 / 純藍 / 純綠等與品牌不符的顏色作為主要 UI 元素色。

### 3.2 CSS 使用場合規範

| 場合 | 使用方式 | 範例 |
|---|---|---|
| **元件間距、排版** | Tailwind utility class | `flex gap-4 rounded-2xl border border-[#f3d5e4]` |
| **Mantine 元件覆蓋** | 集中在 feature 的 `.css` 檔案（如 `worklist.css`） | `.mantine-Table-th { color: #6b5462 !important; }` |
| **Markdown 內容樣式** | CSS Module（`markdown.module.css`） | `styles.markdown` class |
| **全站動畫 / 字體** | `globals.css` | `@keyframes petalFall`, `@font-face` |
| **元件特定複雜樣式** | 與元件同目錄的 `.css` 檔 | `worklist.css` 放在 `worklist/` 目錄 |

> ✅ **優先用 Tailwind class。** 只有在 Tailwind 無法覆蓋（如 Mantine 元件內部 class）或動畫需要 keyframes 時，才寫自訂 CSS。

### 3.3 卡片/容器標準樣式

所有卡片容器應遵循此基礎組合，可依需求增加：

```
rounded-2xl border border-[#f3d5e4] bg-white shadow-sm
hover:shadow-md hover:border-pink-300 transition duration-200
```

### 3.4 背景光暈裝飾（Blur Orbs）

頁面 Hero 區域標準裝飾，複製到 `PageHero` 元件後應從此使用：

```tsx
<div className="absolute inset-0 pointer-events-none">
  <div className="absolute -top-32 -right-32 w-[500px] h-[500px] rounded-full bg-pink-100/50 blur-3xl" />
  <div className="absolute -bottom-16 -left-16 w-80 h-80 rounded-full bg-pink-200/30 blur-3xl" />
</div>
```

> ⚠️ **不要** 在個別頁面手動貼上此結構，應使用 `<PageHero>` 元件。

### 3.5 禁止行為

- ❌ 不使用 inline `style={{ color: '...' }}` 設定靜態顏色（除非有計算值）
- ❌ 不在全局 `globals.css` 加入 feature-specific 樣式
- ❌ 不為新元件使用 `tailwind.config.js` 以外的陌生色碼，應優先用品牌 Token
- ❌ 不重複貼上「書本 SVG 佔位圖」，應使用 `<BookCoverPlaceholder>` 元件

---

## 4. 字串管理規則

### 4.1 所有 UI 文字必須集中於 `src/lib/strings.ts`

**禁止**在元件中直接寫 hardcoded 中文字串。

```tsx
// ❌ 錯誤
<p>沒有符合搜尋條件的書籍。</p>

// ✅ 正確
import { worklist as wlStr } from "@/lib/strings";
<p>{wlStr.noResults}</p>
```

### 4.2 Export 命名規則

每個 `export const` 代表一個功能區塊，命名使用**全小寫英文**：

| Export 名稱 | 對應功能 |
|---|---|
| `site` | 全站名稱 |
| `nav` | 導覽列 |
| `footer` | 頁尾 |
| `auth` | 登入/登出 |
| `settings` | 個人設定 |
| `bookmarks` | 我的收藏/書單 |
| `worklist` | 作品列表頁 |
| `sharedBooklist` | 公開書單分享頁（歷史遺留，考慮改名為 `booklist`） |
| `dashboard` | 後台管理 |
| `books` | 書籍詳情/評論 |
| `posts` | 文章相關 |
| `systemPage` | 系統頁面（隱私/條款/關於） |
| `notFound` | 404 頁面 |
| `common` | 通用按鈕/提示文字 |

### 4.3 Import 別名慣例

```tsx
import { worklist as wlStr } from "@/lib/strings";
import { dashboard as dashStr } from "@/lib/strings";
import { books as bookStr } from "@/lib/strings";
import { sharedBooklist as sbStr } from "@/lib/strings";
```

---

## 5. TypeScript 規則

### 5.1 型別宣告位置

| 型別範圍 | 放置位置 |
|---|---|
| 全域跨模組型別 | `src/types/` 目錄 |
| Feature-specific 型別 | 與 feature 同目錄的 `types.ts` |
| 僅在單一元件使用的介面 | 在元件檔案內 local 宣告 |

### 5.2 禁止行為

- ❌ 不使用 `any`（除非有明確理由並加上 `// eslint-disable` 說明）
- ❌ 不省略函式的回傳型別（除非 TypeScript 能明確推導）
- ❌ Props 型別使用 `interface` 而非 `type`（涉及繼承時）

---

## 6. 可複用元件清單（`components/ui/`）

建立新頁面/功能前，**先確認是否已有以下元件可用**：

| 元件 | Props 簡述 | 取代的 inline 模式 |
|---|---|---|
| `PageHero` | `title`, `description`, `maxWidth?` | Hero section + blur orbs |
| `EmptyState` | `message`, `icon?` | dashed border 空提示框 |
| `BookCoverPlaceholder` | `size?` | 書本 SVG 佔位圖 |
| `ViewToggle` | `value: "grid"\|"list"`, `onChange` | grid/list 切換按鈕 |
| `SectionHeading` | `children`, `rightSlot?` | 帶粉條的 h2 區塊標題 |

---

## 7. 函式工具庫 `src/lib/utils.ts`

以下純函式應從 `lib/utils.ts` 匯入，**不要在各元件各自定義**：

```tsx
import { formatDate, timeAgo } from "@/lib/utils";
```

| 函式 | 說明 |
|---|---|
| `formatDate(value: string \| null)` | 將日期字串格式化為 `zh-TW` 本地化日期 |
| `timeAgo(dateStr: string)` | 將時間戳轉為「X 分鐘前」等相對時間描述 |

---

## 8. Server vs. Client Component 規則

- **預設為 Server Component**，有以下需求時才加 `"use client"`：
  - 使用 `useState` / `useEffect` / `useRef`
  - 使用 event handlers（`onClick`, `onChange` 等）
  - 使用 browser API（`localStorage`, `window` 等）
- **資料抓取優先在 Server Component 完成**，再透過 props 傳給 Client Component
- Server Component 中可直接呼叫 `getSupabaseAdmin()` 存取資料庫

---

## 9. Git / 提交規範

- 提交訊息格式：`<type>: <說明>`
- type 選項：`feat`, `fix`, `refactor`, `style`, `docs`, `chore`
- 範例：`refactor: 提取 EmptyState 通用元件`、`fix: 修正 worklist loading 閃爍`

---

## 10. 禁止操作清單

| 禁止 | 原因 |
|---|---|
| 在元件中直接寫硬編碼中文字串 | 所有字串必須集中於 `strings.ts` |
| 在不同元件各自複製相同 SVG/結構 | 提取為 `components/ui/` 通用元件 |
| 在 `globals.css` 寫 feature 樣式 | 應在 feature 目錄放置對應 `.css` |
| 在多個檔案各自定義 `formatDate` | 集中至 `lib/utils.ts` |
| 新增元件到 `components/` 根目錄 | 應放入對應子目錄（`ui/`, `books/` 等） |
| 使用 `Client` 後綴命名 Client Component | Next.js `"use client"` directive 已足夠標識 |

---

## 11. 後台管理操作稽核紀錄 (Audit Log) 規範

- **強制記錄 CUD 操作**：未來任何後台管理功能新增的 CUD (Create, Update, Delete) 操作，皆**必須**呼叫 `writeAuditLog` 寫入稽核日誌。
- **支援還原功能 (Rollback)**：寫入日誌時，必須精確記錄 `before_data` (操作前的完整資料) 與 `after_data` (操作後的完整資料)，以確保「還原功能」能夠正常運作。
- **統一介面**：日誌的寫入與還原邏輯必須集中實作於 `src/lib/auditLogger.ts`。

---

## 12. 異步操作與載入狀態 (Loading Status) 規範

- **API 呼叫強制載入動畫**：所有在前端（Client Component）進行的 API 呼叫（如資料載入、表單提交、資料 CUD、收藏狀態切換等），皆**必須**加上載入狀態（如 Mantine 的 `Loader` 元件、按鈕的 `loading` 屬性或轉圈圈動畫），以確保良好的使用者體驗。
- **防止重複操作**：在 API 呼叫進行期間，必須禁用（`disabled`）提交按鈕或觸發點，避免使用者因為延遲而重複點擊發送多次請求。
