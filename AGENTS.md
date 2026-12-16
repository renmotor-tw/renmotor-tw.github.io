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

## V4.6.15 官網整合
- 首頁兩條走馬燈只讀公開即時庫存；精選依已挑清單，不當作人氣。評論版型保留在預覽，正式不載入、不自動蒐集。
- 四步選車在 smart-fit.html；身高及偏好是選填提示，資料不足不剔除。內部唯讀盤點位於 assets/vehicle-knowledge/audit.html，不存 CRM 或啟動研究排程。
- 文案從登入後台的 admin.html#social 開啟；社群分享頁只顯示公開庫存，不帶登入資料、手動文字或客戶紀錄。讀取失敗不使用過時快照，不自動發文、不推算熱門。
- 保留 supplier sync 與正式 GA4/CRM。只上傳既定網頁資產；Vercel 由現有鏡像工作流程同步。

## V4.6.42 正式頁首、車輛跑馬燈及詳情
- 兩個入口是 `index.html` 與 `smart-fit.html`；修改車輛詳情時，兩頁都要測試，勿只用其中一個預覽入口。相片／保障／契約／LINE 與選車建議須一致；未填身高只給一般試坐提示。
- 兩頁共用 `home-rails.js`：手機三張方圖、滑動吸附與逐張自動切換，桌機連續慢跑。保留原封面，未知照片不要亂裁；檢查手機選單、社群圖示和收藏／比較五台。
- 中文契約原文不改；英文、越文提示只提供中文原文。保留既有公開庫存、原頁網址與 GA4 追蹤，正式不載入評論預覽或測試資料。

## 一頁式選車（V4.6.50）
- 首頁 `#quickFind` 可收合，與 `#inventory` 共用 `app.js` 的庫存、篩選、詳情與收藏比較；禁止另外載入 `smart-fit.js` 或再抓一份庫存。選用途讀同一車系目錄，沒有目錄不能假裝已篩。
- 舊 `smart-fit.html` 同網域轉至首頁並保留 query/hash，含車輛詳情深連結。測試從首頁和舊書籤進入，查庫存、相簿與兩條跑馬燈仍可使用。
- 放大鏡仍開同頁側欄，與首頁共用一份表單和條件。側欄的進階智慧選車用下拉欄位，取消側欄不套用；首頁維持按鈕。
- 中文桌機兩張活動卡驗收時同時看圖示、標題、贈品名稱和按鈕，不只驗證單一欄位是否斷行。

## 私人後台車款資訊盤點（V4.6.51）
- `admin.html#audit` 登入並通過既有驗證後開啟盤點。只有後台該分頁會嵌入唯讀盤點，離開分頁或登出清空畫面；不更動 CRM、Supabase 或庫存。
- 盤點的原始網址仍可存取公開庫存與車系目錄；後台入口不是替原始頁面加上存取限制。

- 私人後台「社群文案」保留同源且登入後才載入的 iframe，以 ResizeObserver 依內文高度展開，交由後台頁面捲動。不要改回固定視窗高度；離開分頁保留草稿，登出清除 iframe 與尺寸觀察。公開的社群分享頁不共用後台版面。

## 桌機走馬燈（V4.6.53）
- 桌機即使全組車卡放得下，也要接續同組車款並保留一個視窗寬度的尾端副本；副本不進鍵盤巡覽及輔助閱讀順序。驗證 1440、超寬視窗與改變視窗尺寸後的循環接縫。手機仍用三格滑動及逐張自動切換。系統減少動態時停止自動慢跑，保留手動操作。車照與最新／精選選車來源不變。
