# Cloudflare Workers＋D1：現行設定與維運

最後整理：2026-12-30

網站的正式部署是 **單一 Cloudflare Worker＋Static Assets＋D1**：同一個 Worker 提供靜態頁面、`POST /api/apply`（寫 D1）與 `GET /api/health`。沒有 VPS，也不需要 Cloudflare Pages。

## 目前線上設定

| 項目 | 值 |
|---|---|
| 網域 | `https://sugo-girl.cv/`、`https://www.sugo-girl.cv/` |
| Worker name | `fireflygirl` |
| GitHub | `avs-checker/fireflygirl-site`（private） |
| Production branch | `main` |
| 部署方式 | Cloudflare Workers Builds（Git 整合，push 自動部署） |
| Build command | 留空（Workers Builds 會自動 `npm install`） |
| Deploy command | `npx wrangler deploy` |
| Root directory | `/` |
| D1 database | `fireflygirl-applications`，binding `DB` |
| D1 id | `f1aecd85-7106-41e4-aee4-088427172655`（見 `wrangler.jsonc`） |
| Migration | `cloudflare/migrations/0001_init.sql` |
| Health check | https://sugo-girl.cv/api/health → `{"ok":true,"db":true}` |

Git→Cloudflare 的設定步驟見 [GIT_DEPLOY.md](GIT_DEPLOY.md)。

## 檔案

| 檔案 | 用途 |
|---|---|
| `wrangler.jsonc` | Worker name、static assets、`run_worker_first: ["/api/*"]`、D1 binding |
| `cloudflare/worker.mjs` | API 路由＋靜態 assets fallback |
| `cloudflare/apply.mjs` | `POST /api/apply` 的驗證、D1 寫入、CORS |
| `cloudflare/migrations/0001_init.sql` | `applications` 表與 index |
| `.assetsignore` | 不把部署設定、文件、Go 源碼、`.git`、DB 當公開資產 |
| `assets/`、`*.html` | 靜態網站本體（21 個 HTML：7 類 × 3 語系） |

## 路由

`wrangler.jsonc` 把 `/api/*` 優先交給 Worker，其他路徑交給 Static Assets：

| 路由 | 行為 |
|---|---|
| `GET /api/health` | `{"ok":true,"db":true}`（DB ping 失敗時 `db:false`） |
| `POST /api/apply` | 驗證後寫入 `applications`；成功回 `{"ok":true,"id":…}` |
| 其他 `/api/*` | JSON 404 |
| 其他路徑 | 靜態 assets（`index.html`、法務頁、多語頁、圖片…） |

## /api/apply 行為

- 必填：`name`（≥2 字）、`age`（18–80）、`lineId`、`type`、`times`（至少 1 個）、`consent`。
- `type` 只接受原始繁體值：`語聊師` / `字聊師` / `直播` / `三種都想了解`。
- `times` 只接受：`平日上午`、`平日下午`、`平日晚上`、`週末上午`、`週末下午`、`週末晚上`；存進 D1 為 JSON 字串。
- Body 上限 50,000 bytes；JSON parse 失敗 400、too large 413、DB 未綁 503、DB error 500。
- CORS：`Access-Control-Allow-Origin: *`。
- 目前 **沒有** Turnstile 或 rate limiting。若要投廣告，建議先在 Worker 加上 Cloudflare Turnstile 或 Rate Limiting。

## D1 資料

`applications` 欄位（完整定義見 `cloudflare/migrations/0001_init.sql`）：

`id`, `created_at`, `name`, `age`, `line_id`, `line_name`, `role_type`, `identity`, `experience`, `days`, `ig`, `times`, `why`, `source`, `country`

### 查看資料

```bash
cd fireflygirl
npx wrangler login
npx wrangler d1 execute fireflygirl-applications --remote \
  --command "SELECT id, created_at, name, age, line_id, role_type, times FROM applications ORDER BY id DESC LIMIT 50;"
```

### 匯出

```bash
npx wrangler d1 export fireflygirl-applications --remote --output applications.sql
```

### 改 schema

1. 在 `cloudflare/migrations/` 新增 `0002_*.sql`。
2. 套用：`npx wrangler d1 migrations apply fireflygirl-applications --remote`。
3. 本地：`npx wrangler d1 migrations apply fireflygirl-applications --local`。

> 不要直接改 `wrangler.jsonc` 的 `database_id`—那是目前的 production DB。若整個 DB 重建，才需要新建 D1 並把新 id 填回，資料不會自動搬。

## 本機開發（Worker＋D1）

```bash
cd fireflygirl
npm install
npx wrangler login
npx wrangler d1 migrations apply fireflygirl-applications --local
npx wrangler dev
# http://127.0.0.1:8787
```

本地 D1 資料在 `.wrangler/`（已 gitignore）。只跑 `python3 -m http.server` 不會有 `/api/apply`。

## 從零重建 Cloudflare 資源（只在換帳號／重建時需要）

```bash
npx wrangler d1 create fireflygirl-applications
# 把 terminal 回傳的 database_id 填進 wrangler.jsonc
npx wrangler d1 migrations apply fireflygirl-applications --remote
npx wrangler deploy
```

再到 Workers & Pages → `fireflygirl` → Settings → Domains & Routes，確認 `sugo-girl.cv`（以及 `www.sugo-girl.cv`）是這個 Worker 的 custom domain。若用新的 D1，記得重新跑 migration。

## 注意

- 靜態資源由 Static Assets 提供；`.assetsignore` 已排除 `README.md`、`CLOUDFLARE.md`、`GO.md`、`main.go`、`data/`、`.git/` 等，別把這些移出 ignore。
- Cloudflare Workers 只部署 JS Worker 版（`cloudflare/worker.mjs`）；`main.go` 的 Go 版不在 Workers 上跑（見 [GO.md](GO.md)）。
- `www.sugo-girl.cv` 已透過 Worker custom domain 提供；網域重定向可另外在 Cloudflare Redirect Rules 設定。
- Cloudflare 的 clean URL 會把 `/terms.html` 307 到 `/terms`、`/signup-zh-cn.html` 307 到 `/signup-zh-cn`；兩者皆可正常使用。
- `www.sugo-girl.cv` 的 DNS 若是 manual，不要用 A/AAAA 指 Cloudflare IP；要由 Worker 的 Custom domain／route 管理（本例已設定）。
