# 阿人車庫 RenMotor（renmotor-tw.github.io）

貳輪嶼中古機車的獨立展示網站。純靜態站，部署在 GitHub Pages，沒有 build 步驟、沒有 npm。

## 架構
- 前端：原生 HTML / CSS / JS（`index.html`、`app.js`、`styles.css`），不要引入框架或打包工具。
- 車輛資料：`sync_motor.py` 每 15 分鐘（GitHub Actions，`.github/workflows/main.yml`）讀取 shop.2motor.tw 的公開商品，寫入 `vehicles.json` 與 `sync-status.json`。
- `sync_watchdog.py`：外部備援排程，補跑漏掉的同步。
- 多語系：`i18n-site.js`、`i18n-finance.js`（翻譯表）、`i18n.js`（切換邏輯），語言為 zh-Hant / en / vi。
- 私人 CRM：`admin.html` + `admin.js` + Supabase（`crm-setup.sql`、`crm-upgrade-v2.sql`）。

## 指令
- 跑測試：`python -m unittest -v test_sync_motor`
- 本機同步：`python sync_motor.py`（只讀公開頁面）
- 本機預覽：`python -m http.server 8000`

## 規則
- 不要手動編輯 `vehicles.json`、`sync-status.json`，它們由 workflow 自動 commit。
- 改 `sync_motor.py` 一定要同步更新 `test_sync_motor.py`，並確認測試通過。
- 同步只能讀公開商品，不使用任何帳號、私有 API 或登入。
- 新增或修改任何使用者可見的文字，必須同時補 en 與 vi 翻譯。
- `index.html` 有嚴格的 CSP（`default-src 'self'`）：新增外部腳本、圖片、連線來源前要先評估，並同步更新 CSP，不要直接放寬。
- 前端只能放 Supabase publishable / anon key，絕不放 service_role 或 secret key；客戶資料、密碼不進 repo。
- 改 CSS / JS 後，`index.html` 內的 `?v=` 版本參數要一併更新，否則使用者會吃到快取。
- 先改再說明：commit 訊息用繁體中文，一次只做一件事。

## 交接
- 做到一半、或準備換工具（用量上限）時，更新 `HANDOFF.md`：目前進度、已做的決定與原因、暫時寫死的地方、下一步。
- 接手時先讀本檔與 `HANDOFF.md`，再看 `git log -10`。

## V4.5.7 正式版型、選車清單及營運數據
- 正式版以 GitHub Pages `main` 為正本，Vercel 由 `renmotor-vercel` 原有鏡像流程同步；不得將預覽分支整支升為正式。任何發布不得覆蓋 `vehicles.json`、`sync-status.json` 或變更庫存排程。
- 正式首頁使用 `garage-list.js` 及 `garage-ui.js`，只在買家的瀏覽器保存收藏與比較清單，不需登入。比較最多 3 台；下架車保留參考，禁止加入 LINE 詢問。
- 追蹤只送往正式 Pages 既有 GA4，鏡像與開發預覽不重複送；只使用白名單事件/值，搜尋只紀錄有無。不傳客戶資料或自由搜尋字串；CRM 來源由有授權的業務核對後儲存。
- 營運數據中心僅使用已授權的正式 Supabase GA4 快照與 CRM；沒有擴充報表或維度時顯示尚未收到／—，不以測試資料或 0 填補。程式上線不等於 Apps Script 已安裝或換版。依 `ga4/OPS-HANDOFF.md` 核查，不重建觸發器或覆蓋正式資料。
- 回歸：`node --test tests/v457.test.mjs`、`python -B -m unittest -q test_sync_motor`。先確認瀏覽器收藏、三車上限、活動、語系、管理限制及兩站路徑，再發布。測試用假資料僅存在本機測試，禁止帶入正式快照。

## V4.6.0 SEO 與社群分享
- GitHub Pages 是主要公開網址；可索引網站地圖只收錄正式、穩定、公開頁面，不列私人 CRM、停止使用的試算頁、庫存檔或 # 車款片段。Vercel 鏡像保留 Pages canonical。
- OG/Twitter 卡片用現有阿人車庫標誌與台南中古機車介紹，不傳電話、客戶資料或追蹤識別。頁首原三語標題維持，不更動 V4.5.7 分析與庫存。
- 這個版本只做預覽，預覽首頁及檔案加 X-Robots-Tag，未授權不得推正式分支、提交 Search Console 或自動發社群貼文。各平台顯示可能因快取而不同。
