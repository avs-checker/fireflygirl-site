# GitHub → Cloudflare Workers Builds（自動部署）

最後整理：2026-12-30

這個 repo 有兩種實作：

- **Cloudflare Worker（JS）＋ Static Assets＋D1** → 由 Cloudflare 從 Git 拉取、自動部署（正式線上是這個）
- **Go 版**（`main.go`）→ 需自己跑在 VM／容器；Cloudflare Workers 不能跑 Go

## 目前連線設定

| 項目 | 值 |
|---|---|
| GitHub repo | `avs-checker/fireflygirl-site`（private） |
| Production branch | `main` |
| Worker name | `fireflygirl`（要與 `wrangler.jsonc` 的 `name` 一致） |
| Root directory | `/`（repo 根目錄就是站點） |
| Build command | **留空**（Workers Builds 會自動跑 npm install） |
| Deploy command | `npx wrangler deploy` |
| Preview command | `npx wrangler preview`（沒啟用 preview builds） |
| 自動部署 | push 到 `main` 會自動 build & deploy |
| 自訂網域 | `sugo-girl.cv`、`www.sugo-girl.cv`（同一 Worker custom domain） |

## 首次連接（若有一天要重建）

1. Cloudflare Dashboard → **Workers & Pages** → Create → **Import a repository / Connect to Git**（不是 Hello World 模板、不是 Pages）。
2. 選 `avs-checker/fireflygirl-site`。
3. Worker name 填 `fireflygirl`（不要用 repo 名 `fireflygirl-site` 讓它自動帶入）。
4. 設定：
   - Root directory：`/` 或留空
   - Build command：**留空**
   - Deploy command：`npx wrangler deploy`
   - 不勾「啟用預覽構建」、不勾「Cloudflare Access 保護」
   - Build token：保持自動建立新 token
   - Build variables：留空
5. 建立後 push 一次 `main` 即會啟動 build。到 Workers & Pages → `fireflygirl` → Deployments 看 log。

> 表單的 `npx wrangler deploy` / `npx wrangler preview` 只是輸入框的佔位示例；`npx wrangler deploy` 要放在 **Deploy command**，不要填在 Build command。

## D1 前置

production 已建好 D1 `fireflygirl-applications`，id 在 `wrangler.jsonc`（binding `DB`）。如全新建立：

1. Cloudflare → Storage & Databases → D1 → Create database → 名稱 `fireflygirl-applications`。
2. 複製 database ID，更新 `wrangler.jsonc` 的 `database_id`。
3. 套 migration：在 D1 Console 貼上 `cloudflare/migrations/0001_init.sql` 的內容執行，或本地跑：
   ```bash
   cd fireflygirl
   npx wrangler d1 migrations apply fireflygirl-applications --remote
   ```
4. Rebuild／push。

## 自訂網域

Workers & Pages → `fireflygirl` → Settings → Domains & Routes → Add → **Custom domain**，輸入：

- `sugo-girl.cv`
- `www.sugo-girl.cv`

由 Cloudflare 自動建立 Worker DNS 記錄與憑證。不要手動把 www 做成指向 Cloudflare IP 的 A/AAAA。

## 常見錯誤

| 錯誤 | 原因／解法 |
|---|---|
| `The name in your Wrangler configuration file must match the name of your Worker` | Worker name 與 `wrangler.jsonc` 的 `name` 不一致；兩者都改 `fireflygirl` |
| `database not found` | `database_id` 不存在於你的 Cloudflare 帳號；用該帳號 D1 建立並更新 id、跑 migration |
| `Nothing to generate` / build 沒有東西 | 你走錯流程（Hello World 模板）或 Build command 填錯；改用 **Connect to Git**，Build command 留空 |
| 部署後 /terms 回 307 | 正常；Cloudflare clean URL 把 `terms.html` 轉到 `/terms`，最終 200 |
| 推完還看到舊版 | Cloudflare build 約 30–60 秒；等到 Deployments 的 build 完成，必要時 hard refresh |
| Build 成功但頁面 404 | 確認 Root directory 是 `/`、沒有把 `.assetsignore` 改到排除 HTML |

## 備註

- Cloudflare Workers 只讀 `cloudflare/worker.mjs`；`main.go` 僅為 Go 版，不會被 deploy。
- Go 版的靜態檔用 `go:embed`，改 HTML/CSS 後要重新 `go build`。
- push 前可在本地先跑 `python3 -m http.server 8765` 看靜態頁；完整 API 用 `npx wrangler dev`。
- 部署前會自動 npm install；不需要 package-lock。Wrangler 版本由 `package.json` 的 devDependency 決定。
- 相關文件：`CLOUDFLARE.md`（維運／D1）、`README.md`（總覽）。
