# 部署到 Cloudflare（Workers + D1；可選 Pages 前端）

這份專案已經是可部署的 Cloudflare Worker 專案：同一個 Worker 同時提供靜態網站、應徵 API（`POST /api/apply`）與 D1 資料庫寫入。在 Cloudflare 控制台裡入口是 **Workers & Pages → Create → 直接 `wrangler deploy`**。

## 檔案

| 檔案 | 用途 |
|---|---|
| `wrangler.jsonc` | Worker 名稱、static assets、`/api/*` 交由 Worker、D1 binding |
| `cloudflare/worker.mjs` | API 路由 + static assets fallback |
| `cloudflare/apply.mjs` | 伺服器端驗證 + 寫入 D1 |
| `cloudflare/migrations/0001_init.sql` | `applications` 資料表 |
| `.assetsignore` | 不把部署檔／README／preview 當公開靜態資產上傳 |

## 方案 A（推薦）：Workers + Static Assets + D1

### 1) 登入並安裝
```bash
cd fireflygirl
npm install
npx wrangler login
```

### 2) 建立 D1 資料庫
```bash
npx wrangler d1 create fireflygirl-applications
```
終端會印出一段設定，內含 `database_id = "xxxxxxxx-..."`。把 `wrangler.jsonc` 裡的 `database_id`（目前是先前暫存帳號的 id，請務必換成你自己 Cloudflare 帳號建立的 id）換成那個 id。

### 3) 建表（遠端）
```bash
npx wrangler d1 migrations apply fireflygirl-applications --remote
```

### 4) 部署
```bash
npx wrangler deploy
```
成功後會得到 `https://fireflygirl.<你的 subdomain>.workers.dev`。

驗收：
- 打開網站 → 應徵表單送出 → 看到「收到了！」成功畫面
- `https://…/api/health` 應回 `{"ok":true,"db":true}`
- 查看資料：
  ```bash
  npx wrangler d1 execute fireflygirl-applications --remote \
    --command "SELECT id, created_at, name, age, line_id, role_type, times FROM applications ORDER BY id DESC LIMIT 50;"
  ```

日後改網站再用 `npx wrangler deploy`；改 schema 則新增 migration 後再一次 apply。

### 本機開發
```bash
npx wrangler d1 migrations apply fireflygirl-applications --local
npx wrangler dev
# http://127.0.0.1:8787
```
本機資料存在 `fireflygirl/.wrangler`（已 git-ignore）。

### 自訂網域
Cloudflare Dashboard → Workers & Pages → `fireflygirl` → Settings → Domains & Routes → Add → Custom domain。
之後把 `index.html` 的 JSON-LD 網址及 OG 圖 URL 從 `https://sugo-girl.cv/` 改成你的網域。

### 查看／匯出應徵資料
```bash
npx wrangler d1 export fireflygirl-applications --remote --output applications.sql
```

## 方案 B：Pages 放前端 + 同一個 Worker 當 API

可以只用 Pages 放靜態網站（Cloudflare Dashboard → Workers & Pages → Create → Pages → Direct Upload，直接上傳 `fireflygirl/` 資料夾；不要上傳 `cloudflare/`、`wrangler.jsonc`、`preview/`）。
但**表單 API 還是要有 Worker**：照方案 A 的步驟 1–4 把 Worker 部署好，然後把 `index.html` 的

```html
<meta name="apply-endpoint" content="/api/apply">
```

改成 Worker 的完整網址，例如：

```html
<meta name="apply-endpoint" content="https://fireflygirl.<subdomain>.workers.dev/api/apply">
```

API 已回傳 `Access-Control-Allow-Origin: *`，所以 Pages 的網域（`*.pages.dev` 或自訂網域）可以直接呼叫。若日後想要更嚴格的 CORS，可在 `cloudflare/apply.mjs` 的 `CORS` 內限制來源。

## 注意

- 這支 API 目前沒有驗證碼或速率限制；若要公開大量投放廣告，建議加上 Cloudflare Turnstile 或 Rate Limiting。
- 伺服器端會再次驗證：姓名 ≥ 2 字、年齡 18–80、LINE ID 必填、時段至少一個、需同意。
- 送出資料會存進 D1 的 `applications` 表；`times` 欄位是 JSON 字串（例如 `["平日晚上","週末下午"]`）。
- `/api/apply` 成功回傳 `{"ok":true,"id":12}`；驗證失敗回 400，DB 未綁定回 503。

## Git → Cloudflare 自動部署

見 `GIT_DEPLOY.md`。
