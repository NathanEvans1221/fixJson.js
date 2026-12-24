[English](./README.md) | 繁體中文 | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md)

# 🛠️ fixJson.js
✨ 找出異常 JSON 的真正問題，並在需要時可控修復 — 不再盲猜錯誤，也避免靜默改壞資料！ 🧹

> 💡 **解決什麼痛點：** 當 API、Webhook、系統 Log 或外部資料傳入異常 JSON 時，`JSON.parse()` 的錯誤訊息往往不夠清楚（在 Node.js 24 V8 的部分 `Unexpected token` 訊息中甚至少了位置資訊）；而盲目靜默修復的工具則可能把上游 bug 藏起來，變成「看似合法但資料錯誤」的隱患。`fixJson.js` 協助你**精準定位問題行號、欄位與上下文**，並在確定需要搶救時**安全修復常見格式缺陷**，且不改動合法 JSON 與字串內容。

![fixJson.js logo](./assets/logo.svg)

```javascript
// 來自 Log 或舊版 API 的異常輸入
const bad = '{name:test,active:TRUE,currency:,items:[1,2,3'
const { result, error, fixes } = fix_json(bad)
// result => '{"name":"test","active":true,"currency":"","items":[1,2,3]}'
// error  => null（無法修復時會回傳行號、欄位與上下文）
// fixes  => 逐筆列出修復項目，例如 missing_closing_bracket "]"、missing_closing_brace "}"
```

### 適用情境
- **診斷上游問題**：在 JSON 無法修復時取得清楚的 `line`、`column` 與前後上下文（相容 Node.js 24 V8 錯誤訊息），也能透過 `fixMissingComma: false` / `--no-fix-comma` 停用自動補逗號以利嚴格檢視。
- **可控資料搶救**：當無法修改上游來源時，安全修復常見格式問題（未加引號 key/value、空值欄位、大寫 `TRUE`/`FALSE`/`NULL`、多餘或漏掉的逗號、不平衡括號）。
- **零副作用快速路徑**：合法 JSON 直接原樣回傳，完整保留跳脫字元與字串內容。

# 📦 安裝
```
npm install fix-json-format
```

# ✨ 功能
- 合法 JSON 快速路徑（原樣回傳，避免改動既有資料與型別）
- 修正缺少引號的 key/value（含未加引號的中文 key）
- 修正缺少逗號（支援 `fixMissingComma` / `--no-fix-comma` 開關）
- 修正多餘與連續逗號（僅處理結構層，不誤改字串內容）
- 修正不平衡括號（以 stack 依開啟順序補齊，不誤改字串內容）
- 空值欄位自動補成空字串 `""`
- 支援 `null` / `true` / `false`（未加引號的大寫 `NULL` / `TRUE` / `FALSE` 自動轉小寫）
- 支援數字欄位（含負數、小數與科學記號）
- 支援時間格式 (ISO/一般格式)、IPv6 格式 (`::ffff:x.x.x.x`) 與 URL
- 完整保留跳脫字元與字串內容（如 `\"`、`\\`、Windows 路徑）
- 支援多行 JSON
- **錯誤提示** - 修復失敗時顯示錯誤行號、欄位與上下文（相容 Node.js 24 V8 錯誤訊息）
- **TypeScript 支援** - 完整類型定義與 `returnObject` 函式重載
- **ESM/CommonJS 支援** - 透過獨立 `index.mjs` wrapper 完整支援具名匯出與預設匯出
- **CLI 工具** - 命令列介面

# 📋 環境需求
- Node.js `>=20.19.0`

# 📝 範例

## CLI 命令列
```bash
# 從檔案讀取
fix-json-format input.json

# 從標準輸入讀取（隱含管線或顯式 -）
cat input.json | fix-json-format
cat input.json | fix-json-format -

# 輸出到檔案
fix-json-format input.json -o output.json

# 停用自動修復漏逗號
fix-json-format input.json --no-fix-comma

# 唯讀檢測（將問題印到 stderr，有任何問題或錯誤時回傳 exit code 1）
fix-json-format input.json --check

# 輸出修復結果並將診斷清單印到 stderr
fix-json-format input.json --report

# 格式化縮排輸出（預設 2 空格，或指定 0-10 空格）
fix-json-format input.json --pretty
fix-json-format input.json --indent 4

# 顯示說明
fix-json-format --help
```

## CommonJS
```javascript
const { fix_json } = require("fix-json-format")
```

## ESM / TypeScript
```javascript
import { fix_json } from "fix-json-format"
// 或預設匯出
import fixJson from "fix-json-format"
```

## 使用方式
```javascript
// 回傳物件格式 (預設) - 包含錯誤資訊與 fixes 診斷清單
const { result, error, fixes } = fix_json(str)
if (error) {
  console.error(error)
  // 輸出: JSON Syntax Error at line 1, column 10: ...
}
if (fixes.length > 0) {
  console.log(fixes)
  // [{ type: "missing_closing_bracket", line: 1, column: 16, original: "", fixed: "]", message: 'Missing closing bracket "]"' }]
}

// 向後相容 - 回傳字串（TypeScript 會自動推導為 string）
const strResult = fix_json(str, { returnObject: false })
```

# ⚙️ 選項
| 參數 | 類型 | 預設 | 說明 |
|------|------|------|------|
| returnObject | boolean | true | 回傳 `{ result, error, fixes }` 物件，設為 false 回傳字串 |
| fixMissingComma | boolean | true | 自動修復漏逗號 |

# 🧪 測試與檢查
```bash
npm test             # Jest 單元與 CLI 測試
npm run test:legacy  # 原有測試腳本 (test.js)
npm run lint         # ESLint 檢查
npm run format:check # Prettier 格式檢查
```

## CLI 測試
```bash
# 本地開發測試
npm link                    # 連結本地指令
fix-json-format --version   # 顯示版本
fix-json-format --help      # 顯示說明
echo '{name:"test"}' | fix-json-format  # 修復 JSON

# 或直接使用 npx (不需安裝)
npx fix-json-format --version
echo '{name:"test"}' | npx fix-json-format
```

# 📋 更新日誌
請見 [CHANGELOG.md](./CHANGELOG.md)。

# 🚀 npm 版本發佈
發佈與上架步驟已移至獨立文件：[docs/RELEASING.md](./docs/RELEASING.md)。
