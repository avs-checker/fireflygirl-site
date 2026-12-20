# 螢火蟲SUGO Girl — Go 版伺服器

`main.go` 是把本目錄的 Cloudflare Worker＋D1 版本翻成的 Go 伺服器。

## 對應關係

| Cloudflare 版 | Go 版 |
|---|---|
| `cloudflare/worker.mjs` 的 `/api/health` | `GET /api/health` → `{"ok":true,"db":true}` |
| `cloudflare/apply.mjs` 的 `/api/apply` | `POST /api/apply`：相同欄位、驗證、錯誤文字與 CORS |
| D1 `applications` 表 | SQLite（`modernc.org/sqlite`，同 `cloudflare/migrations/0001_init.sql` schema） |
| Static Assets | `go:embed` 內嵌整站（HTML、assets、preview） |
| `request.cf.country` | `CF-IPCountry` header（放在 Cloudflare 後面時會自動有） |

## 執行

```bash
cd fireflygirl
go run .
# 或
go build -o fireflygirl-server .
./fireflygirl-server
```

預設會聽 `:8080`，SQLite 檔在 `data/applications.db`（首次啟動自動建表）。

環境變數：

- `PORT`：預設 `8080`
- `ADDR`：可直接指定 e.g. `127.0.0.1:8080`（優先於 PORT）
- `DB_PATH`：預設 `data/applications.db`

## 測試

```bash
cd fireflygirl
go test ./...
```

## 注意事項

- 靜態檔案是 `go:embed` 進 binary 的，改 HTML/CSS 後要重新 `go build`。
- Go 版可以放在任何支援 Go 的 VM / 容器 / PaaS；Cloudflare Workers 不跑 Go。
- 公開的頁面網址、`assets/img/...` 與表單欄位和 Cloudflare 版相同。
- `terms.html` 與 clean URL `/terms` 兩者都能開（Go 版不會 307，直接回 200）。
- 若要沿用同一份網站資料：把 `DB_PATH` 指向持久磁碟即可；記得備份 `data/applications.db`。
