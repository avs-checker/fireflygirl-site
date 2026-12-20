# GitHub → Cloudflare Workers Builds 自動部署

這份 repo 含兩種實作：**Cloudflare Worker（JS）+ Static Assets + D1**（CF 從 Git 拉取用這套）與 **Go 版**（`main.go`，需在一般 VM/Go 平台執行；Cloudflare Workers 不跑 Go）。

## 前置：建 D1 資料庫（帳號 Casiotr@gmail.com）

1. 登入 Cloudflare → Storage & Databases → **D1** → Create database → 名稱 `fireflygirl-applications`。
2. 複製 database ID，去 repo 的 `wrangler.jsonc` 把 `database_id` 的值換成它。
3. 套用 migration：Cloudflare D1 Console → 把 `cloudflare/migrations/0001_init.sql` 貼上執行；或本機執行：

```bash
cd fireflygirl
npx wrangler d1 migrations apply fireflygirl-applications --remote
```

## GitHub → Cloudflare Workers Builds

1. Cloudflare Dashboard → **Workers & Pages** → Create → **Import a repository / Connect to Git**。
2. 選 GitHub repo `avs-checker/fireflygirl-site`（private）。
3. 設定：
   - Root directory: `/`（repo 根目錄就是網站）
   - Build command: `npm install`
   - Deploy command: `npx wrangler deploy`
4. Save and Deploy。每次 push 到 `main` 會自動 build & deploy。
5. 綁自訂網域：Workers & Pages → `fireflygirl` → Settings → Domains & Routes → Add → Custom domain。

## 注意

- `wrangler.jsonc` 的 `database_id` 必須先換成你帳號產生的 id，否則 Cloudflare build 會報 database not found。
- 如果 dashboard 只能用「build command」一個欄位：填 `npm install && npx wrangler deploy`。
- Cloudflare Workers 只會讀 `cloudflare/worker.mjs`；`main.go` 僅作 Go 版備份，請用 `go run .`。
- Go 版的靜態檔案用 `go:embed`，改 HTML/CSS 後要重新 `go build`。
- `.assetsignore` 已排除 main.go / GO.md / data / .git，不會把源碼或資料庫當公開檔。
