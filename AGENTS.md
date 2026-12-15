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
