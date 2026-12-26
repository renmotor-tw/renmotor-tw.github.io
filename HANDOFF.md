# 交接紀錄

## 目前進度

## 已做的決定（與原因）

## 暫時寫死／待處理

## 下一步

### 2026-12-26 阿人精選
- 依使用者同意：至少3次點閱、近7個完整日、前12台；每週輪換推薦補位車，不掛熱門。以目前 main 為基準套用既有 featured-weekly-rotation 的最小變更。
- 新增回歸先復現四項失敗：8台限制、1–2次錯誤入榜、缺圖重複編號誤判、超過12台。修正後 29 個 Node 與 6 個 Python 測試通過。真實瀏覽器環境因 Chromium 執行檔缺失尚未驗收。
- 正式前台、Google Apps Script、Supabase、同步排程均未修改。home-featured.json 為空白安全預設。
- 正式發布前核對當前主分支差異、GA4 唯讀 previewRenMotorFeatured()、完整無抽樣的近7日資料及排除重複編號。GA4_FEATURED_CLEAN_SINCE 必須有已驗證的日期才設定；GA4_FEATURED_GITHUB_TOKEN 只在 Apps Script 私密屬性中設定、勿入原始碼。未啟用時保持補位，不能宣稱熱門已串接。正式部署以明確授權為準。
