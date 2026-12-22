# 螢火蟲SUGO Girl｜招募網站

以「暗夜裡的螢火蟲光」為主視覺的招募 one-page 網站。內容結構參考 [羽你學苑](https://yuni-family.netlify.app/?go=top)（語聊師／字聊師招募、主播政策、新人流程、FAQ、面試表單），視覺節奏參考 [JDI 脈動傳媒](https://jdi-pulse.com/)（深色底、大字、圓角卡片、發光強調色、跑馬燈、編號 section）。

## 快速預覽

```bash
cd fireflygirl
python3 -m http.server 8765
# 打開 http://localhost:8765
```

也可以直接以瀏覽器開啟 `index.html`（Google Fonts 與部分 clipboard 功能需要連網）。

## 檔案結構

```
fireflygirl/
├── index.html
├── README.md
├── CLOUDFLARE.md
├── robots.txt
├── wrangler.jsonc
├── package.json
├── .assetsignore
├── .gitignore
├── preview/
│   ├── desktop-hero.jpg
│   ├── desktop-full.jpg
│   ├── girls.jpg
│   └── mobile-hero.jpg
├── cloudflare/
│   ├── worker.mjs
│   ├── apply.mjs
│   └── migrations/0001_init.sql
└── assets/
    ├── favicon.svg
    ├── css/style.css
    ├── js/app.js
    └── img/
        ├── og.jpg            # 1200 × 630 社群分享圖
        ├── apple-touch-icon.png
        ├── noise.png         # 細微紙紋顆粒
        └── girls/
            ├── 01.webp … 05.webp   # 5 張 4:5 主播照片（由九宮格素材切割）
```

## 已完成的功能

- **環繞頭像**：hero orb 外圍有 9 個圓形頭像（5 位女生＋ Gina 第 13 組第 8 張 `assets/img/girls/06.webp`＋ s11 第 5 張 `assets/img/girls/07.webp`＋ s5 第 6 張 `assets/img/girls/08.webp`＋ s7 第 3 張 `assets/img/girls/09.webp`）沿軌道 36 秒一圈旋轉；頭像反向保持正立，`prefers-reduced-motion` 時停轉。
- **直播主播 floating chip**：hero orb 右上新增 `.float-chip--live` 框，文字「直播主播／展現才藝型」。
- **職缺 floating chip 等距**：語聊師／直播主播／字聊師三框改為約 120° 的正三角配置（上左／上右／正下），並向外移到不遮住圓圈；已移除 0 元浮動框。
- **網站 Logo**：使用 SUGO 官方彩色 `assets/img/sugo-logo.png`（header/footer 品牌 icon、favicon、apple-touch-icon、JSON-LD logo）。
- **Hero**：Canvas 螢火蟲粒子（滑鼠可輕輕推開光點）、旋轉環形文字、發光核心、浮動職缺小卡、四項數據亮點。hero 有「背景動效 開／關」按鈕（localStorage 記憶）；系統 reduce-motion 時預設靜止、可按鈕開啟，手機版粒子數與移動速度已加強。
- **跑馬燈**：不簽約／不綁固定時數／一對一教學等關鍵訊息連續輪播。
- **為什麼是螢火蟲SUGO Girl**：6 張特色卡（三不原則以螢光黃綠強調）。
- **招募職缺**：字聊師、語聊師、直播三張大型卡片，皆標「無經驗可」；卡片 CTA 會自動預選表單的應徵類型。
- **發光小測驗**：3 題互動，結果分為「聲音型／文字型／雙棲型螢火蟲」，並把推薦職缺帶入表單。
- **主播政策**：鑽石兌現比例（10,000 鑽石 = 1 美金、10 美金可提現、每週提現）、禮物 70% 分成、遊戲分成、每日上榜獎勵最高 200 美金；3–5 分鐘影片申請方式、黃金／白銀主播門檻與底薪、重要規則與 5 項福利；鑽石試算滑桿按新比例換算，附原政策海報連結（assets/img/policy.jpg）。
- **新人流程**：5 步流程 + CTA。
- **廳長故事**：3 則引言式故事卡（Jessica（照片頭貼 `assets/img/story-jessica.webp`）／創辦人 · 螢火蟲 / 螢你相戀；我是丑女客服（照片頭貼 `assets/img/story-ugly-customer.webp`）／廳長 · 螢火蟲；比奇堡最漂亮的女孩（照片頭貼 `assets/img/story-bikini-bottom.webp`）／廳長 · 螢火蟲 / 螢火民心）。
- **女孩們寫真牆**：5 張官方提供的主播照片、5 位主播（Gina、蓓蓓、嘉嘉、Emily、史奴比；4:5、640×800 WebP；從 6 張九宮格素材切割，已避開含小孩／多人臉的格子）。SUGO 風格等尺寸方格：桌機 3 欄、5 張時第二列 2 張置中，≤980px 2 欄。滑鼠移入有 zoom，點擊開啟原生 `<dialog>` lightbox；可前後切換、方向鍵與 Esc 關閉；方格下方為 CTA 橫幅。
- **FAQ**：12 題可展開 / 收合的問答（同時間只開一題）。
- **應徵表單**：欄位驗證（姓名、年齡 ≥18、LINE ID、可配合時段、同意條款）、錯誤提示、送出成功狀態、可回到表單修改。
- **其他**：fixed header 捲動變色、頁面進度條、mobile menu、scroll reveal、to-top、浮動 mobile CTA、複製官方 LINE ID、`prefers-reduced-motion` 支援、SEO meta / Open Graph / JSON-LD。
- **Cloudflare Worker API**：`POST /api/apply` 伺服器端驗證 → D1 `applications` 表；`GET /api/health`；前端送出中／成功／失敗狀態。
- **SUGO 邀請**：應徵區的 SUGO 邀請卡、成功畫面與頁尾都有入口。分享連結 https://m-share.sugo.com/s/HdDeYD（用連結下載並註冊會自動綁定），推薦碼 **BXSLNF** 可一鍵複製。

## 設計 tokens

| 用途 | Token | 色值 |
|---|---|---|
| 夜色背景 | `--bg` | `#050806` |
| 螢火蟲主光 | `--lime` | `#ccff3f` |
| 暖光輔助 | `--amber` | `#ffd25a` |
| 主要文字 | `--text` | `#f2f8e9` |
| 次要文字 | `--muted` | `#8e9d86` |
| 卡片描邊 | `--line` | `rgba(214,255,181,.12)` |

字體：`Noto Sans TC`（中文標題 900）、`Space Grotesk`（英文 / 數字標籤）、`Instrument Serif` italic（Girl / 引言）。視覺圖形為 CSS / SVG / Canvas 原創；女孩們的 5 張照片由官方提供（已排除含小孩及多人臉的格子）。

## 女孩們照片

- `assets/img/girls/01.webp` ~ `05.webp` 是 640 × 800（4:5）的主播照片，由用戶提供的九宮格圖切割而來。切割後的原始格子放在 `.ref/photos/tiles/`，含小孩的 `s4_r1c3` 與多人臉的 `s1_r1c2` / `s1_r2c2` / `s2_r2c1` / `s6_r3c3` 未使用；目前 01 取自 `s13_r2c1`、02 取自 `s5_r2c2`、03 取自 `s12_r1c2`、04 取自 `s11_r3c2`、05 為單張原圖。
- 目前 5 張：`01` `s13_r2c1`（Gina・灰色上衣）、`02` `s5_r2c2`（蓓蓓・藍色上衣）、`03` `s12_r1c2`（Emily・米色西裝外套）、`04` `s11_r3c2`（嘉嘉・淺綠色上衣）、`05` 單張原圖（史奴比・玩偶照）。
- **換照片**：保持檔名與 4:5 比例覆蓋即可；同時更新 `<img>` 的 `alt`、按鈕上的 `data-name` / `data-role` / `data-quote` / `data-alt` 及卡片文字。
- **新增或減少**：在 `.girls-grid` 增刪 `<article class="girl ...">`，flex 會自動流動（桌機 3 欄、平板與手機 2 欄；不足一列時置中）；JS 依 `[data-girl-open]` 數量自動更新「01 / 05」與箭頭循環。
- 5 張 WebP 共約 290 KB，全部使用 `loading="lazy"`。

## SUGO 推薦連結

- 分享連結：https://m-share.sugo.com/s/HdDeYD
- 推薦碼：**BXSLNF**（顯示在應徵區的 SUGO 邀請卡、成功畫面與頁尾；點擊可複製）
- 用連結下載並註冊會自動綁定邀請者。
- SUGO 服務協議（服務條款）：站內 `terms.html`（依官方 sugo.live 2026-05-21 繁體版重建，11 章、含八、退款；4 個 contact@sugochat.com mailto）。
- SUGO 兒童安全政策：站內 `child-safety.html`（轉載官方 zh-TW 政策，含 11 節錄與 mailto 舉報信箱；首頁頁尾＋邀請卡提示＋條款頁皆可進入）。
- SUGO 社區公約：站內 `community-guidelines.html`（轉載官方 zh-TW；6 節錄、87 條清單、目錄；首頁頁尾＋邀請卡提示＋條款頁＋兒安頁皆可進入）。
- SUGO 隱私政策：站內 `privacy-policy.html`（轉載官方 zh-TW 翻譯；11 節錄、目錄、contact@sugo.com mailto；首頁＋法務頁互連）。
- SUGO 平臺規範：站內 `platform-rules.html`（轉載官方 zh-TW；總則／開播違規管理辦法／附則，5 個目錄節點）。
- 要更換連結／推薦碼：全站搜尋 `BXSLNF` 與 `m-share.sugo.com/s/HdDeYD` 即可。

## 上線前要替換的 placeholder

1. **官方 LINE**：已設為 **@178hbbxe**（`index.html` 的顯示文字與 `line.me` 連結、`app.js` 的複製按鈕都是同一組；如要更換搜尋 `@178hbbxe` 即可）。
2. **Email**：`hello@sugo-girl.cv` 仍是示範信箱。
3. **網域**：JSON-LD 裡的 `https://sugo-girl.cv/` 與 OG 圖請改成正式網域。
4. **表單後端**：已改為打 Cloudflare Worker 的 `POST /api/apply`（D1 儲存）→ 見 [CLOUDFLARE.md](CLOUDFLARE.md)。本機靜態預覽若沒起 Worker，送出會顯示「送出失敗，請加入官方 LINE」而不會假成功。
5. **數據**：2 大合作平台（Sugo /） / 3 種職缺 / 1:1 / 0 元及主播政策數字皆依本次提供的政策圖謄寫，正式上線前請確認現行制度。

## 部署

**Cloudflare Workers + D1 已設定完成**：`wrangler.jsonc` + `cloudflare/worker.mjs` + `cloudflare/migrations/0001_init.sql`。詳見 [CLOUDFLARE.md](CLOUDFLARE.md)。

- Workers（推薦，一站）：`npm install` → `npx wrangler login` → `npx wrangler d1 create fireflygirl-applications`（把 id 填進 `wrangler.jsonc`）→ `npx wrangler d1 migrations apply fireflygirl-applications --remote` → `npx wrangler deploy`。
- Pages 仍可只放靜態前端：把 `<meta name="apply-endpoint">` 改成 Worker 的完整 `/api/apply` 網址即可（API 已開 CORS）。
- 其他靜態平台（Netlify / Vercel / GitHub Pages）仍可放前端，只是表單需另接 Worker API 或把 endpoint 指向你的 Worker。

整個 `fireflygirl/` 資料夾可使用相對路徑；網址在子路徑（例如 `/fireflygirl/`）也能運作。

## 備註

- 無 JavaScript 時內容仍可閱讀；互動（quiz / 表單 / 計算機）需要 JS。
- `prefers-reduced-motion` 開啟時，螢火蟲只畫靜態畫面，所有動畫幾乎停止。
- 已用 Playwright（Chrome）在 1440px 與 390px 兩種寬度檢查：無水平溢出，quiz／計算機／FAQ／表單／mobile nav／女孩們 lightbox 全數通過。並用 `wrangler dev`（Workers + D1）驗證：表單成功寫入 `applications`、年齡 < 18 回 400、API 失敗時顯示官方 LINE 提示。

## Go 版

另附可獨立執行的 Go 單一執行檔版：`main.go`（`go:embed` 靜態站＋`net/http`＋SQLite），執行方式與對應關係見 `GO.md`。

## 多語系自動切換

網站支援繁體中文（預設）、簡體中文與英文，依瀏覽器語言自動切換：

- 繁體：`index.html`、`terms.html` 等原檔
- 简体：`index-zh-cn.html`、`terms-zh-cn.html` 等（OpenCC）
- English：`index-en.html`、`terms-en.html` 等（`assets/js/app.en.js`）
- 自動判斷：`assets/js/lang.js` 讀 `navigator.languages`；手動選單在 footer，選擇存 `localStorage['ff-lang-pref']`（`auto`＝清除記憶）
- 每頁都有 `hreflang`（zh-Hant / zh-Hans / en / x-default）
- 表單 `value`／`data-apply-type` 保持原始繁體值，Worker 驗證不受語言影響

### 發光小測驗

3 題皆為 A 語聊／B 字聊／C 直播；多數決決定結果（聲音型／文字型／直播型），三題各選不同則為三棲型（CTA＝「三種都想了解」）。`data-quiz-answer` 值：`voice`、`text`、`live`。

### 註冊教學（獨立頁）

獨立頁：`signup.html`（繁中）、`signup-zh-cn.html`、`signup-en.html`；主選單與 footer 連到對應語系頁。三步：下載／開啟 SUGO → 註冊成功後看系統訊息 → 點「加入公會」；附邀請碼 BXSLNF、下載連結與手動綁定路徑（我的 → 邀請好友 → 輸入邀請碼）。頁面使用 terms 頁的 topbar 版型並有 hreflang；首頁已移除 #signup section，quiz 08、apply 09。

### 商店下載按鈕

footer 左側品牌區（「✦ 2026 現正招募中」下方）新增兩個商店 badge（三語）：App Store 與 Google Play。連結：`https://apps.apple.com/us/app/id1574436604`、`https://play.google.com/store/apps/details?id=com.voicemaker.android`。圖檔：`assets/img/app-store-badge.png`、`google-play-badge.png`（繁中/簡中）、`google-play-badge-en.png`（English）。

### signup-zh-cn 橫幅

`signup-zh-cn.html` 標題下、三步流程上加入 `assets/img/signup-zh-cn-promo.webp`（800×400「SUGO 速聊 字聊師招募」）；`.signup-promo` 最大 800px 置中、手機 100% 寬。

### signup-zh-cn 官方風 hero

`signup-zh-cn.html` 最上方加入 `vc-hero`：SUGO 速聊 h1＋官方介紹文案＋「成为主播」CTA（→ m-share.sugo.com/s/HdDeYD）＋App Store/Google Play 徽章＋手機 App 截圖。素材：`voicemaker-hero-bg.webp`、`sugo-app-phone.webp`；≤900px 單欄。原三步註冊教學改用 h2 保留。

### 手機 footer

≤760px 手機 footer：探索／工作型態並排在最前，之後才是品牌區（logo／標語／2026／商店徽章），最後聯絡我們；桌面維持品牌最前。≤560px 兩欄、`.footer-col` gap 7px、lang-pick nowrap；390px footer 高度約 1150→884px。

### 手機 footer QR

≤760px `.footer-contact` 改 `justify-content:flex-start;gap:28px`：390px QR 左邊由 294→217（往左 77px），桌面維持 space-between。

### 手機 apply 區 LINE QR

≤600px `.apply-line` 改 `grid-template-columns:max-content minmax(0,1fr)`、`.apply-line__qr` 加 `justify-self:start`：390px QR 左邊由 265→153（往左約 112px），文字欄縮成內容寬；≤600px 以外維持原本右側版面。
