# 螢火蟲SUGO Girl — Go 版伺服器

最後整理：2026-12-30

`main.go` 是把 Cloudflare Worker＋D1 版對接到 Go 的單一執行檔版本：`go:embed` 靜態站＋`net/http`＋SQLite（`modernc.org/sqlite`）。適合放 VPS／容器／支援 Go 的 PaaS；**Cloudflare Workers 不跑 Go**。

## 對應關係

| Cloudflare 版 | Go 版 |
|---|---|
| `cloudflare/worker.mjs` 的 `/api/health` | `GET /api/health` → `{"ok":true,"db":true}` |
| `cloudflare/apply.mjs` 的 `/api/apply` | `POST /api/apply`：相同欄位、驗證、錯誤文字與 CORS |
| D1 `applications` 表 | SQLite（`data/applications.db`，同 `cloudflare/migrations/0001_init.sql` schema） |
| Static Assets | `go:embed *.html assets preview`（全部 21 個多語 HTML＋圖片） |
| `request.cf.country` | `CF-IPCountry` header |

## 執行

需要 Go 1.26.4（見 `go.mod`）：

```bash
cd fireflygirl
go run .
# 或
go build -o fireflygirl-server .
./fireflygirl-server
# http://localhost:8080
```

環境變數：

- `PORT`：預設 `8080`
- `ADDR`：直接指定，例如 `127.0.0.1:8080`（優先於 PORT）
- `DB_PATH`：預設 `data/applications.db`（首次啟動自動建表；`data/` 已 gitignore）

## 測試

```bash
cd fireflygirl
go test ./...
```

## 注意事項

- 靜態檔是 `go:embed` 進 binary 的；改 HTML／CSS 後要重新 `go build`。
- `//go:embed *.html assets preview` 已包含 `index`、`signup` 與 5 個法務頁的三語版本；新增頂層 HTML 會自動包含，但新增其他資料夾要另加 embed pattern。
- Go 版 `/terms` 與 `/terms.html` 都直接 200（不 307）；其他 extensionless clean path 也有 fallback。
- 這個 Go 版沒有管理介面；資料存在 local SQLite，備份 `data/applications.db` 即可（另有 `.db-wal`、`.db-shm` 時一起備份）。
- 要回傳正確的國家代碼，請放在 Cloudflare proxy 或自己補 `CF-IPCountry` header。
- Cloudflare 正式站只部署 JS Worker；Go 版僅是並行實作，詳見 [README.md](README.md)。
