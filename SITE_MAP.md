# 百合坂 v2 網站頁面層級

依 `v2/src/app` 的路由與頁面之間的連結整理（`main` 分支）。`(main)` 是 Next.js 的路由群組，不會出現在網址上。

## 一、目前的網址結構

```mermaid
graph TD
    root["/ 首頁"]

    subgraph mainGroup["前台 (main)：有導覽列與頁尾"]
        worklist["/worklist 作品列表"]
        book["/books/[isbn] 書籍頁"]
        explore["/explore 探索"]
        booklists["/booklists 公開書單列表"]
        vote["/votes/[id] 投票活動"]
        post["/posts/[slug] 文章"]
        about["/about 關於"]
        privacy["/privacy 隱私權政策"]
        terms["/terms 服務條款"]
    end

    sharedList["/booklist/[token] 單一公開書單<br/>（不在 (main) 群組）"]

    subgraph accountGroup["帳號"]
        login["/login 登入"]
        callback["/auth/callback OAuth 回呼"]
        settings["/settings 個人設定"]
        bookmarks["/settings/bookmarks 我的收藏"]
    end

    subgraph dashGroup["後台 /dashboard"]
        dash["/dashboard 總覽"]
        blog["/dashboard/blog 文章"]
        blogEdit["/dashboard/blog/new、/[id]"]
        carousels["/dashboard/carousels 輪播"]
        carouselEdit["/dashboard/carousels/new、/[id]"]
        dbooks["/dashboard/books 書籍"]
        dbookEdit["/dashboard/books/new、/[id]"]
        images["/dashboard/images 圖片"]
        users["/dashboard/users 使用者"]
        votes["/dashboard/votes 投票活動"]
        system["/dashboard/system 系統"]
        logs["/dashboard/system/logs 系統日誌"]
    end

    root --> worklist --> book
    root --> explore
    root --> post
    explore --> booklists
    explore --> sharedList
    explore --> vote
    explore --> post
    explore --> book
    booklists --> sharedList
    vote --> book
    root -. 頁尾 .-> about
    root -. 頁尾 .-> privacy
    root -. 頁尾 .-> terms

    login --> callback
    settings --> bookmarks
    bookmarks -. 分享連結 .-> sharedList

    dash --> blog --> blogEdit
    dash --> carousels --> carouselEdit
    dash --> dbooks --> dbookEdit
    dash --> images & users & votes
    dash --> system --> logs
```

實線是頁面上的連結，虛線是頁尾或複製出來的分享連結。

## 二、頁面清單

### 前台

| 網址 | 頁面 | 從哪裡進入 | 導覽列高亮 |
|---|---|---|---|
| `/` | 首頁 | 導覽列、標誌 | 首頁 |
| `/worklist` | 作品列表 | 導覽列 | 作品 |
| `/books/[isbn]` | 書籍頁（沒有 ISBN 時用 ID 前 8 碼） | 作品列表、探索搜尋、投票、首頁 | 作品（`/book` 開頭） |
| `/explore` | 探索：投票活動、公開書單、最新留言、站內搜尋（`?q=`） | 導覽列、我的收藏 | 探索 |
| `/booklists` | 所有公開書單（可搜尋、分頁） | 探索頁「公開書單」區塊的「查看全部」 | **無** |
| `/booklist/[token]` | 單一公開書單（`token` 為 8 碼分享代碼） | 探索、公開書單列表、我的收藏的分享連結 | **無**，而且沒有前台的導覽列與頁尾 |
| `/votes/[id]` | 投票活動（`id` 為前 8 碼） | 探索頁投票區塊 | **無** |
| `/posts/[slug]` | 文章 | 首頁、探索搜尋、最新留言 | 無 |
| `/about`、`/privacy`、`/terms` | 系統頁面 | 頁尾 | 無 |

### 帳號

| 網址 | 頁面 | 備註 |
|---|---|---|
| `/login` | 登入 | |
| `/auth/callback` | OAuth 回呼 | 不直接造訪 |
| `/settings` | 個人設定 | viewer 點頭像時進入；其他角色進入 `/dashboard` |
| `/settings/bookmarks` | 我的收藏與書單 | |

### 後台（`/dashboard`）

側邊欄與總覽卡片都由 `components/dashboard/navigation.ts` 產生，各角色看到的項目不同。

| 網址 | 頁面 |
|---|---|
| `/dashboard` | 總覽 |
| `/dashboard/blog`、`/new`、`/[id]` | 文章列表、新增、編輯 |
| `/dashboard/carousels`、`/new`、`/[id]` | 輪播列表、新增、編輯 |
| `/dashboard/books`、`/new`、`/[id]` | 書籍列表、新增、編輯 |
| `/dashboard/images` | 圖片 |
| `/dashboard/users` | 使用者、留言、書單管理 |
| `/dashboard/votes` | 投票活動 |
| `/dashboard/system`、`/logs` | 系統設定、系統日誌 |

## 三、分類原則

把頁面分成兩種，網址規則不同：

| 種類 | 規則 | 例子 |
|---|---|---|
| **瀏覽用的列表**（區塊底下的子頁） | 放在所屬區塊底下，讓導覽列知道使用者在哪個區塊 | `/explore/booklists` |
| **可以單獨分享的內容**（一本書、一篇文章、一個書單、一個活動） | 放在根目錄，用短網址，不跟著區塊走 | `/books/[isbn]`、`/posts/[slug]`、`/booklist/[token]`、`/votes/[id]` |

理由：

- 單一內容會被貼到社群、聊天室，網址越短越好。從哪個區塊點進去不重要，而且同一本書可能同時出現在作品列表、探索搜尋、投票。
- 單一內容的網址不放在區塊底下，之後探索頁改版或改名，分享出去的連結也不受影響。
- 列表本身很少被分享，主要靠導覽列進出，放在區塊底下才能讓「探索」高亮。

## 四、需要調整的地方

依上面的原則，只有一個頁面需要搬：

| 頁面 | 目前 | 建議 | 理由 |
|---|---|---|---|
| 公開書單列表 | `/booklists` | `/explore/booklists` | 瀏覽用的列表，屬於探索 |
| 單一公開書單 | `/booklist/[token]` | **不變** | 獨立的分享頁 |
| 投票活動 | `/votes/[id]` | **不變** | 會被分享的單一活動 |

列表搬走之後，根目錄只剩 `/booklist/[token]`，原本 `booklist` 和 `booklists` 只差一個 `s` 的問題也消失了。

```mermaid
graph TD
    explore["/explore 探索"]
    booklists["/explore/booklists 公開書單列表"]
    sharedList["/booklist/[token] 單一公開書單（獨立分享頁）"]
    vote["/votes/[id] 投票活動"]

    explore --> booklists
    booklists --> sharedList
    explore --> sharedList
    explore --> vote
```

搬移時要一起處理：

1. **舊網址轉址**：在 `next.config` 加上 `/booklists` → `/explore/booklists` 的永久轉址（308），保留 `?q=`、`?page=`。
2. **連結**：探索頁「公開書單」區塊的「查看全部」。
3. **SEO**：`booklists/page.tsx` 的 `buildMetadata` `path`、`app/sitemap.ts`。
4. **文件**：`AGENTS.md` 目錄結構的說明。

`/explore` 開頭的頁面都會讓導覽列的「探索」高亮，不需要修改 `Navbar.tsx`。

## 五、可以另外考慮

- **投票活動頁的導覽列高亮**：`/votes/[id]` 留在根目錄的話，導覽列不會有任何項目高亮。可以在 `Navbar.tsx` 的「探索」項目加上 `/votes`（作品項目已經用同樣的方式加了 `/book`），網址不用改。
- **單一公開書單的版面**：目前沒有導覽列與頁尾，訪客看完書單後找不到進入網站的入口。保持獨立的話，建議至少在頁面上方或下方放一個回到百合坂的小連結。
