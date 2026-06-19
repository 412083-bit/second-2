# 化學元素判斷遊戲 - Google 試算表 + GAS 完整設定步驟

本說明檔詳細記錄如何讓前端網頁透過 Google Apps Script 將元素查詢紀錄寫入 Google 試算表，並由試算表讀回歷史紀錄。

## 1. 準備工作

1. 確認你已登入 Google 帳號。
2. 開啟專案資料夾，包含以下檔案：
   - `index.html`
   - `styles.css`
   - `script.js`
   - `apps-script/Code.gs`
   - `apps-script/appsscript.json`
3. 如果這些檔案尚未建立，請先使用專案中的範例檔案內容。

## 2. 建立 Google 試算表

1. 前往 Google 試算表：`https://sheets.google.com`
2. 建立新的試算表。
3. 在第一列建立標題欄位：
   - A1：`Timestamp`
   - B1：`Element Name CN()`
   - C1：`Element Name (EN)`
   - D1：`Atomic Number`
4. 試算表建立完成後，從網址列複製試算表 ID。
   - 例如：`https://docs.google.com/spreadsheets/d/1AbCdEFgHiJklMnOpQrstUVwxyz12345/edit`
   - Sheet ID 為：`1AbCdEFgHiJklMnOpQrstUVwxyz12345`

## 3. 建立 Google Apps Script 專案

1. 開啟 Google Apps Script：`https://script.google.com`
2. 建立新的專案。
3. 將 `apps-script/Code.gs` 的內容貼到這個專案中。
4. 將 `SPREADSHEET_ID` 改成你的 Google 試算表 ID。

### 3.1 `apps-script/Code.gs` 應該包含

- `doGet(e)`：處理查詢元素與讀取歷史紀錄
- `doPost(e)`：處理寫入試算表紀錄
- `lookupElement(name)`：依據中文名稱回傳英文名稱與原子序數
- `getSheet()`：開啟指定試算表並建立工作表
- `loadHistory()`：讀取試算表內容並回傳歷史紀錄
- `createJsonResponse(payload)`：回傳 JSON 格式資料

### 3.2 `apps-script/appsscript.json` 設定

確保 `apps-script/appsscript.json` 包含：

```json
{
  "timeZone": "Asia/Taipei",
  "dependencies": {},
  "exceptionLogging": "STACKDRIVER"
}
```

- 這個設定檔可以讓 Apps Script 使用預設時區並開啟例外日誌。

## 4. 部署 Apps Script 為 Web App

1. 在 Apps Script 編輯器中按下右上角「部署」按鈕。
2. 選擇「新建部署」。
3. 部署類型選擇「Web App」。
4. 設定：
   - `執行身分`：你的帳號
   - `誰有權存取`：任何人（包含匿名使用者）或你想要的存取範圍
5. 部署完成後，複製 Web App URL。

> 這個 URL 會用在前端 `script.js` 的 `GAS_WEB_APP_URL`。

## 5. 更新前端設定

1. 開啟專案中的 `script.js`。
2. 找到第一行：

```js
const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec';
```

3. 將 `YOUR_SCRIPT_ID` 改成你實際的 Web App URL。

例子：

```js
const GAS_WEB_APP_URL = 'https://script.google.com/macros/s/AKfycbxyz12345abcd/exec';
```

## 6. 前端行為說明

### 查詢元素資訊

當使用者在 `index.html` 輸入中文元素名稱，按下「查詢元素資訊」時：

1. `script.js` 會先檢查本機內建 `chemicalElements` 資料。
2. 若找到，會填入英文名稱與原子序數。
3. 若沒有本機資料，會透過 `callGasApi({ action: 'lookup', name })` 呼叫 Apps Script。
4. Apps Script 會回傳 JSON 格式的元素資訊。

### 存入 Google 試算表紀錄

按下「送出紀錄到 Google Sheet」時：

1. 前端會呼叫 `callGasApi(...)`，送出 `action: 'save'` 與元素資料。
2. Apps Script 的 `doPost(e)` 會解析 POST 內容。
3. 再將欄位寫入 Google 試算表：
   - Timestamp
   - Element Name (CN)
   - Element Name (EN)
   - Atomic Number

### 讀出歷史紀錄

`loadHistory()` 會呼叫 `action: 'history'`。
Apps Script 會讀取 Google 試算表資料，並回傳成陣列格式，前端接著顯示在歷史紀錄表格中。

## 7. 檢查與測試

1. 開啟 `index.html`（建議使用本機簡易伺服器開啟，避免瀏覽器 `file://` 的跨域限制）。
2. 輸入中文元素名稱，例如：`鐵`、`氧`、`氮`。
3. 點擊「查詢元素資訊」，確認英文名稱與原子序數正確顯示。
4. 點擊「送出紀錄到 Google Sheet」，確認網頁提示成功。
5. 開啟 Google 試算表，確認紀錄已新增。
6. 重新整理頁面，確認歷史紀錄可正確讀出。

## 8. 使用本機伺服器開啟網頁（可選）

如果你從本機直接開啟 `index.html` 遇到 CORS 或 fetch 問題，建議用簡單伺服器：

```bash
cd /workspaces/second-2
python3 -m http.server 8000
```

然後在瀏覽器開啟：

```text
http://localhost:8000/index.html
```

## 9. 如果要擴充更多元素

若想增加更多化學元素資料，可以編輯 `apps-script/Code.gs` 中的 `chemicalElements` 物件，例如：

```js
'鈦': { english: 'Titanium', atomic: 22 },
'鎳': { english: 'Nickel', atomic: 28 }
```

然後重新部署 Apps Script。

## 10. 重要注意事項

- `SPREADSHEET_ID` 必須正確，否則 Apps Script 無法開啟試算表。
- 若現場測試出現權限錯誤，請確認 Web App 的存取權限是否設定為「任何人」或授權的帳號。
- 若想保護資料安全，請依照需求調整 Apps Script 部署存取設定。

---

此檔案即完整的操作步驟文件，請依序執行每一個步驟，即可完成「化學元素判斷遊戲」的 Google 試算表儲存與讀取功能。