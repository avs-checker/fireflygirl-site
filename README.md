# 螢火蟲SUGO Girl｜招募網站

招募字聊師、語聊師與直播主播的 one-page 網站。視覺為深色底＋螢火蟲黃綠光，主要招募頁為繁體／簡體／English 三語系；另有獨立的註冊教學頁與 5 個法務頁。

- **線上**：https://sugo-girl.cv/
- **GitHub**：https://github.com/avs-checker/fireflygirl-site（private，`main`）
- **架構**：Cloudflare Workers＋Static Assets＋D1（不需要 VPS）
- **最後整理**：2026-12-30

## 文件導覽

| 文件 | 內容 |
|---|---|
| [README.md](README.md) | 本文件：專案總覽、結構、功能與修改指南 |
| [CLOUDFLARE.md](CLOUDFLARE.md) | Workers／D1 的現行設定、API 與維運 |
| [GIT_DEPLOY.md](GIT_DEPLOY.md) | GitHub → Cloudflare Workers Builds 設定 |
| [GO.md](GO.md) | 另一份 Go 伺服器版（不在 Cloudflare Workers 上跑） |

## 快速開始

### 靜態預覽

```bash
cd fireflygirl
python3 -m http.server 8765
# http://localhost:8765
```

> 靜態 Server 沒有 `/api/apply`，按送出會失敗（會引導加官方 LINE）；要測表單請跑 Worker。

### 本機 Worker＋D1

```bash
cd fireflygirl
npm install
npx wrangler login
npx wrangler d1 migrations apply fireflygirl-applications --local
npx wrangler dev
# http://127.0.0.1:8787
```

### 常用 npm scripts

| Script | 用途 |
|---|---|
| `npm run dev` | `wrangler dev`（含 API） |
| `npm run deploy` | `wrangler deploy` |
| `npm run db:migrate:local` | 套用本地 D1 migration |
| `npm run db:migrate:remote` | 套用遠端 D1 migration |

## 已上線設定

| 項目 | 值 |
|---|---|
| 網域 | `https://sugo-girl.cv/`、`https://www.sugo-girl.cv/` |
| Worker | `fireflygirl` |
| GitHub repo | `avs-checker/fireflygirl-site`，production branch `main` |
| 部署方式 | Cloudflare Workers Builds（push 到 main 自動 build） |
| Static assets | 網站根目錄（`.assetsignore` 排除內部檔案） |
| D1 | `fireflygirl-applications`（binding `DB`，id 見 `wrangler.jsonc`） |
| migration | `cloudflare/migrations/0001_init.sql` |

Cloudflare Workers Builds 設定：Root directory `/`、Build command **留空**（Workers Builds 會自動 npm install）、Deploy command `npx wrangler deploy`。詳見 [GIT_DEPLOY.md](GIT_DEPLOY.md)。

## 檔案結構

```text
fireflygirl/
├── index.html                 # 繁中主頁（預設）
├── index-zh-cn.html           # 簡體主頁
├── index-en.html              # English 主頁
├── signup.html / signup-zh-cn.html / signup-en.html   # 獨立註冊教學頁
├── terms*.html                # SUGO 服務協議
├── privacy-policy*.html       # SUGO 隱私政策
├── child-safety*.html         # 兒童安全政策
├── community-guidelines*.html # 社區公約
├── platform-rules*.html       # 平臺規範
├── assets/
│   ├── css/style.css
│   ├── js/app.js              # 繁中互動
│   ├── js/app.zh-cn.js        # 簡中互動
│   ├── js/app.en.js           # English 互動
│   ├── js/lang.js             # 瀏覽器語言自動切換＋語言選單
│   └── img/                   # Logo、QR、相片、商店徽章、hero 素材…
├── cloudflare/
│   ├── worker.mjs             # /api/* 路由＋靜態 fallback
│   ├── apply.mjs              # /api/apply 驗證＋D1 寫入
│   └── migrations/0001_init.sql
├── main.go / main_test.go / go.mod / go.sum   # Go 版（見 GO.md）
├── wrangler.jsonc / package.json
├── preview/                   # 桌機與手機截圖
├── README.md / CLOUDFLARE.md / GIT_DEPLOY.md / GO.md
└── robots.txt
```

共 21 個 HTML＝7 類頁面 × 3 語系（主頁、註冊教學、5 個法務頁）。

語言檔名規則：繁體無後綴、簡體 `-zh-cn`、英文 `-en`。

## 首頁資訊架構

1. **Hero**：螢火蟲 canvas、環形軌道頭像（9 個）、發光核心、三個職缺 chip、數據亮點、背景動效開關
2. Ticker 跑馬燈
3. `#why` **01 · WHY FIREFLY**：為什麼是我們
4. `#jobs` **02 · OPEN ROLES**：字聊師／語聊師／直播主播
5. `#income` **03 · 主播政策**：鑽石換算、分潤、門檻、福利
6. `#process` **04 · HOW IT WORKS**：5 步新人流程
7. `#stories` **05 · THEIR LIGHT**：3 則廳長故事
8. `#girls` **06 · THE GIRLS**：5 位女孩的寫真牆＋ lightbox
9. `#faq` **07 · FAQ**：12 題 FAQ
10. `#quiz` **08 · FIND YOUR GLOW**：發光小測驗
11. `#apply` **09 · APPLY NOW**：線上應徵表單與 SUGO 邀請卡

主選單：為什麼是我們／招募職缺／主播政策／新人流程／女孩們／常見問題／**註冊教學**（連結獨立頁）／立即應徵。

### 女孩名單（照頁面順序）

| # | 名字 | 職位／風格 | 照片 |
|---|---|---|---|
| 01 | Gina | 語聊師・深夜電台系 | `assets/img/girls/01.webp` |
| 02 | 蓓蓓 | 語聊師・慢熟系 | `assets/img/girls/02.webp` |
| 03 | Emily | 字聊師・一句話接住你 | `assets/img/girls/03.webp` |
| 04 | 嘉嘉 | 字聊師・安靜的陪伴 | `assets/img/girls/04.webp` |
| 05 | 史奴比 | 語聊師・開麥就會發光 | `assets/img/girls/05.webp` |

換照片時要同步改 `<img alt>` 與按鈕上的 `data-name` / `data-role` / `data-quote` / `data-alt`。`girls/06.webp`～`09.webp` 只用於 hero 環繞頭像。

## 功能重點

- **Hero 動效**：Canvas 螢火蟲、旋轉環形文字、9 個環繞頭像；「背景動效 開／關」存 `localStorage`（系統 reduced-motion 時預設靜止）。
- **主播政策**：10,000 鑽石＝1 美金、10 美金可提現、每週提現、禮物 70% 分成、每日上榜獎勵最高 200 美金；3–5 分鐘影片申請、黃金／白銀門檻、規則與福利、鑽石試算滑桿。原始政策海報：`assets/img/policy.jpg`。
- **應徵表單**：必填姓名／年齡 18–80／LINE ID／應徵類型／至少一個時段／同意；前端驗證、送出中／成功／失敗狀態、成功畫面可回到表單修改；表單欄位另可選填身份、經驗、IG、原因。
- **互動**：FAQ 同時只開一題、女孩照片 lightbox（方向鍵／Esc）、複製官方 LINE、固定頂部導覽、手機選單、進度條、mobile CTA。
- **法務頁**：terms（11 章，含退款）、privacy-policy、child-safety、community-guidelines、platform-rules；與首頁互連，每頁三語＋ hreflang。

### 發光小測驗

3 題、每題 A／B／C：

- A = `voice` 聲音型 → 語聊師
- B = `text` 文字型 → 字聊師
- C = `live` 直播型 → 直播主播
- 多數決；若三題各選不同 → **三棲型螢火蟲**，CTA type＝`三種都想了解`

結果的 `data-apply-type` 一定是 Worker 接受的原始值（`語聊師`／`字聊師`／`直播`／`三種都想了解`）。詳情可查 `assets/js/app*.js` 的 `RESULTS` 物件。

### 註冊教學頁

- `signup.html`／`signup-zh-cn.html`／`signup-en.html`，從首頁選單／footer「註冊教學」進入。
- 三步：**下載／開啟 SUGO → 註冊成功後查看系統訊息 → 點「加入公會」完成認證**。
- 邀請碼 `BXSLNF`；手動綁定：我的 → 邀請好友 → 輸入邀請碼。
- 簡體版 `signup-zh-cn.html` 另有官方風格的 `vc-hero`（SUGO 速聊、成为主播 CTA、商店徽章、手機圖）與「字聊師招募」banner（`assets/img/signup-zh-cn-promo.webp`）。

### SUGO 邀請與商店下載

- 分享連結：https://m-share.sugo.com/s/HdDeYD
- 邀請碼：**BXSLNF**
- App Store（US）：https://apps.apple.com/us/app/id1574436604
- Google Play：https://play.google.com/store/apps/details?id=com.voicemaker.android
- 商店徽章在 footer 品牌區（「✦ 2026 現正招募中」下方），三語都使用；`signup-zh-cn` hero 也有同樣按鈕。
- 官方 LINE：**@178hbbxe**（https://line.me/R/ti/p/@178hbbxe），服務時間每日 07:30–23:30
- Email：`hello@sugo-girl.cv`

## 表單 API 與 D1

```text
GET  /api/health   → { "ok": true, "db": true }
POST /api/apply    → { "ok": true, "id": <id> }
```

- 表：D1 `applications`（`cloudflare/migrations/0001_init.sql`）  
  欄位：id、created_at、name、age、line_id、line_name、role_type、identity、experience、days、ig、times、why、source、country
- `times` 以 JSON 字串儲存；`role_type` 是上文四個原始 type 之一。
- Server 端驗證：姓名長度、年齡 18–80、LINE ID、type、時段、consent；body 上限 50KB；CORS 全開。
- 未綁 D1 回 503；DB error 回 500；成功回 200。
- 這個 API 目前沒有 Turnstile／rate limit，要投廣告前建議補上。

查看資料（需先在本地 `npx wrangler login`）：

```bash
npx wrangler d1 execute fireflygirl-applications --remote \
  --command "SELECT id, created_at, name, age, line_id, role_type, times FROM applications ORDER BY id DESC LIMIT 50;"
```

## 多語系

- 繁體：`*.html`（預設）
- 简体：`*-zh-cn.html`（OpenCC 轉換）
- English：`*-en.html`（`app.en.js`）
- `assets/js/lang.js` 讀 `navigator.languages`：zh-TW／zh-HK／zh-Hant → 繁體；zh-CN／zh-SG／zh-Hans → 簡體；其他 → 英文。
- 手動選單在 footer；選擇存 `localStorage['ff-lang-pref']`（選「自動」會刪除）。`?nolang=1` 可暫停自動切換。
- 每頁都有 `hreflang`（zh-Hant／zh-Hans／en／x-default）。
- 表單的 `value`／`data-apply-type` 保持原始繁體值，不受語言切換影響。

## 設計與素材

| 用途 | Token | 色值 |
|---|---|---|
| 夜色背景 | `--bg` | `#050806` |
| 螢火蟲主光 | `--lime` | `#ccff3f` |
| 暖光輔助 | `--amber` | `#ffd25a` |
| 主要文字 | `--text` | `#f2f8e9` |
| 次要文字 | `--muted` | `#8e9d86` |
| 卡片描邊 | `--line` | `rgba(214,255,181,.12)` |

字體：`Noto Sans TC`（中文）、`Space Grotesk`（英文數字）、`Instrument Serif` italic。素材包含：`sugo-logo.png`、`line-qr.png`（官方 LINE QR）、`og.jpg`、`noise.png`、`policy.jpg`、`story-*.webp`、`girls/01–09.webp`、商店徽章與 `vc-hero` 的 `voicemaker-hero-bg.webp`／`sugo-app-phone.webp`。

換標題、Hero（`index.html` 開頭）、區段文字、Q&A 直接改 HTML。改互動（quiz 結果、表單訊息、複製按鈕）要改 `app.js` 的三個語言版本。改首頁都記得同步 `index-zh-cn.html` 與 `index-en.html`。

## 修改與維運備忘

- **改邀請碼／連結**：全站搜 `BXSLNF`、`m-share.sugo.com/s/HdDeYD`；商店連結搜 `apps.apple.com`、`play.google.com`。
- **改 schema**：在 `cloudflare/migrations/` 新增下一個 `0002_*.sql`，再 `npx wrangler d1 migrations apply fireflygirl-applications --remote`。
- **上線**：直接 push `main`；Cloudflare Workers Builds 會自動 build & deploy（約 30–60 秒）。不用手動 wrangler deploy。
- **不要**把 `.wrangler/`、`node_modules`、`data/`、DB 檔、`.git` 上傳；`.assetsignore` 已列出相關排除（含 Go 源碼、文件）。
- 新增 HTML 圖或文字時，記得 `.assetsignore` 不要把要公開的資產排除；不要把 README／雲端設定檔放進資產。
- 法務頁英文是機器輔助翻譯；正式使用前建議人工校閱，尤其條款與退款條文。
- 政策數字／「下載量已破百萬」等文案取自官方資料與政策海報，正式投放前依現行制度確認。
- 舊的 `preview/desktop-hero.jpg`／`mobile-hero.jpg` 是早期預覽；最新參考看 `preview/desktop-full.jpg` 與 `preview/girls.jpg`。

## 檢查方式

- Playwright（Chrome）曾檢查 1440／1024／768／600／390px：無水平 overflow，quiz／計算機／FAQ／表單／mobile nav／lightbox 正常。
- Worker 本機：`npx wrangler dev` 測 `GET /api/health` 與 `POST /api/apply`。
- Go 版：`go test ./...`（詳見 [GO.md](GO.md)）。
