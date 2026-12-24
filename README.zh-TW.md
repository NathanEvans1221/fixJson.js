[English](./README.md) | 繁體中文 | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md)

# 🛠️ fixJson.js
✨ 找出異常 JSON 的真正問題，並在需要時可控修復 — 不再盲猜錯誤，也避免靜默改壞資料！ 🧹

> 💡 **解決什麼痛點：** 當 API、Webhook、系統 Log 或外部資料傳入異常 JSON 時，`JSON.parse()` 的錯誤訊息往往不夠清楚（在 Node.js 24 V8 的部分 `Unexpected token` 訊息中甚至少了位置資訊）；而盲目靜默修復的工具則可能把上游 bug 藏起來，變成「看似合法但資料錯誤」的隱患。`fixJson.js` 協助你**精準定位問題行號、欄位與上下文**，並在確定需要搶救時**安全修復常見格式缺陷**，且不改動合法 JSON 與字串內容。

![fixJson.js logo](./assets/logo.svg)

```javascript
// 來自 Log 或舊版 API 的異常輸入
const bad = '{name:test,active:TRUE,currency:,items:[1,2,3'
const { result, error } = fix_json(bad)
// result => '{"name":"test","active":true,"currency":"","items":[1,2,3]}'
// error  => null（無法修復時會回傳行號、欄位與上下文）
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
// 回傳物件格式 (預設) - 包含錯誤資訊
const { result, error } = fix_json(str)
if (error) {
  console.error(error)
  // 輸出: JSON Syntax Error at line 1, column 10: ...
}

// 向後相容 - 回傳字串（TypeScript 會自動推導為 string）
const strResult = fix_json(str, { returnObject: false })
```

# ⚙️ 選項
| 參數 | 類型 | 預設 | 說明 |
|------|------|------|------|
| returnObject | boolean | true | 回傳 `{ result, error }` 物件，設為 false 回傳字串 |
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

## v1.1.1
- 將預設 `README.md` 改為英文版，並新增 `README.zh-TW.md`（繁體中文）、`README.zh-CN.md`（簡體中文）與 `README.ja.md`（日文）及雙向語言切換連結
- 新增 `AGENTS.md`，規範多語系 README 同步與專案開發慣例

## v1.1.0
- 重構 `fix_json` 核心解析為 `JSON.parse` 快速路徑 + 字串感知掃描器 + stack 括號平衡，保留跳脫字元與字串內容，空值欄位補成 `""`，大寫 `TRUE` / `FALSE` / `NULL` 自動轉小寫，並相容 Node.js 24 V8 錯誤訊息位置推算（#1 / PR #6）
- 新增 `index.mjs` wrapper 修正 ESM 預設匯出，並於 `index.d.ts` 補上函式重載（#2 / PR #8）
- 排除 `test.js` 與 Jest 衝突、修正假陽性判定、整理衝突測資並補齊邊界測試（#3 / PR #7）
- 補強 CLI（顯式 `-`、拒絕未知選項與缺少 `-o` 參數、寫檔 `try/catch`、`--no-fix-comma`）並新增 `cli.test.js`（#4 / PR #9）
- 補齊 `package.json` 的 `files` 白名單與 `engines.node`（`>=20.19.0`），遷移至 ESLint 10 flat config、Prettier 與 GitHub Actions CI（#5 / PR #10）

## v1.0.3
- 新增 CLI 命令列工具

## v1.0.2
- 新增 TypeScript 類型定義 (.d.ts)
- 新增 ESM 模組支援
- 同步版本號

## v1.0.1
- 新增多餘逗號自動修復
- 新增不平衡括號自動修復
- 新增字串值缺少引號修復
- 效能優化 (Stage 分組 + 替換表)

## v1.0.0
- 初始版本
- 修正缺少引號的 key/value
- 修正缺少逗號
- 修正空值欄位
- 支援 null/true/false 布林值
- 支援數字欄位
- 支援時間格式
- 支援 IP 格式
- 支援多行 JSON
- 錯誤提示功能

# 🚀 npm 版本發佈
發佈與上架步驟已移至獨立文件：[docs/RELEASING.md](./docs/RELEASING.md)。
