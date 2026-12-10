# 測驗站子網域設定（quiz.yurizaka.com）

測驗站和主站是同一個 Next.js 專案、同一個 Vercel 專案；用子網域進來時，`src/middleware.ts` 會把 `/` 改寫到 `/quiz` 頁面（規則見 `src/lib/quizHost.ts`）。不需要另外部署，只要讓 `quiz.yurizaka.com` 指到同一個 Vercel 專案。

## 1. Vercel：加入網域
1. Vercel 專案 → **Settings → Domains** → **Add**，輸入 `quiz.yurizaka.com`。
2. 環境選 **Production**，**不要**勾選「Redirect to another domain」（要直接服務這個網域，不是轉址）。
3. Vercel 會顯示它要的 DNS 記錄，**以畫面顯示的值為準**（通常是 CNAME 指向 `cname.vercel-dns.com`）。

## 2. Cloudflare：新增 DNS 記錄
1. Cloudflare → `yurizaka.com` → **DNS → Records → Add record**。
2. 類型 `CNAME`、名稱 `quiz`、目標填 Vercel 顯示的值。
3. **Proxy status 設為「DNS only」（灰色雲朵）**。Vercel 需要自己簽發 SSL 憑證，經過 Cloudflare 代理（橘色雲朵）常導致憑證驗證失敗或重新導向迴圈；如果一定要開代理，SSL/TLS 模式必須是 **Full (strict)**。
4. 回到 Vercel Domains 頁面，狀態變成 **Valid Configuration** 即完成（DNS 生效通常幾分鐘）。

## 3. 環境變數（Vercel → Settings → Environment Variables）
| 變數 | 說明 |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | 必須是 `https://yurizaka.com`（Production）。主站 `/quiz` 轉址到測驗站、測驗站其他路徑導回主站都靠它判斷。設定後需重新部署，因為它在建置時寫入 |
| `NEXT_PUBLIC_QUIZ_URL` | 選填，預設 `https://quiz.yurizaka.com`；子網域不同時才需要設定 |

## 4. 部署後驗證
- `https://quiz.yurizaka.com/` 顯示測驗頁。
- `https://yurizaka.com/quiz` 會 308 轉址到 `https://quiz.yurizaka.com/`。
- `https://quiz.yurizaka.com/worklist` 會 308 轉址到 `https://yurizaka.com/worklist`。
- 預覽部署（`*.vercel.app`）直接開 `/quiz` 可以測試，不會被轉址。

## 本機測試
- 直接開 `http://localhost:3000/quiz`。
- 想測試子網域行為：開 `http://quiz.localhost:3000/`（Chrome / Firefox 會自動把 `*.localhost` 解析到本機）。

## 注意
- 年齡確認（`localStorage`）以網域為單位，第一次進測驗站會再問一次。
- Google Analytics 目前沒有跨網域設定，測驗站和主站會被視為不同的來源。
- 測驗站網址不在主站的 sitemap 內（不同網域）；需要的話到 Google Search Console 另外新增 `quiz.yurizaka.com` 資源。
