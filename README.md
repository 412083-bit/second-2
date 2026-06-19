# 化學元素判斷遊戲

這個專案是一個化學元素查詢遊戲，可以：
- 輸入化學元素的中文名稱
- 系統自動查詢並顯示英文名稱和原子序數
- 將查詢紀錄儲存到 Google Sheet

## 檔案結構

- `index.html`：前端網頁介面
- `styles.css`：前端樣式
- `script.js`：前端邏輯，支援查詢元素、送出紀錄到 GAS API、讀取歷史紀錄
- `apps-script/Code.gs`：Google Apps Script 程式碼，支援查詢元素、儲存紀錄到 Google Sheet、讀取歷史紀錄
- `apps-script/appsscript.json`：Apps Script 專案設定

## 部署步驟

### 1. 建立 Google Sheet 並取得 ID

1. 前往 [Google Sheets](https://sheets.google.com)
2. 建立新的試算表
3. 複製 URL 中的 Sheet ID（例如：`https://docs.google.com/spreadsheets/d/1abc...xyz/edit` 中的 `1abc...xyz`）

### 2. 部署 Google Apps Script

1. 前往 [Google Apps Script](https://script.google.com)
2. 新增專案
3. 將 `apps-script/Code.gs` 的內容貼入主要腳本檔案
4. 將 `SPREADSHEET_ID` 替換成你的 Sheet ID
5. 保存專案（按下 Ctrl+S）
6. 點選「部署」→「新建部署」
7. 選擇類型為「Web App」
8. 設定：
   - 執行身分：你的帳號
   - 執行對象：任何人（包含匿名使用者）
9. 部署並複製 Web App URL

### 3. 更新前端設定

1. 開啟 `script.js`
2. 將 `GAS_WEB_APP_URL` 的值改成你部署的 Web App URL

### 4. 使用

開啟 `index.html`：
- 輸入化學元素的中文名稱（例如：鐵、氧、碳）
- 按「查詢元素資訊」自動填入英文名稱和原子序數
- 按「送出紀錄到 Google Sheet」保存查詢紀錄
- 歷史紀錄會顯示已儲存的查詢

## 包含的化學元素

內建資料包含常見的 25 個化學元素，包括：
- 氫、氦、碳、氮、氧、氟、氖
- 鈉、鎂、鋁、矽、磷、硫、氯、氬、鉀、鈣
- 鐵、銅、鋅、銀、金等

## 技術特性

- 前端優先使用本機內建元素資料庫（快速、無網路需求）
- 如需要，前端可呼叫 GAS API 進行查詢
- 所有查詢紀錄存儲在 Google Sheet 中
- 支援繁體中文

## 注意事項

- 若尚未設定 GAS Web App URL，前端會自動使用本機內建資料
- GAS API 需要正確的 Google Sheet 權限才能儲存資料
- 首次部署 GAS 可能需要授權存取 Google Sheet