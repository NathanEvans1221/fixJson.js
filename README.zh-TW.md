[English](./README.md) | 繁體中文 | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md)

# 🛠️ fixJson.js
✨ 修正不正常的 JSON 資料格式，並提供強大的偵錯功能！ 🧹

> 💡 **核心優勢：** 當你遇到格式錯誤的 JSON 導致解析失敗時，不需要再辛苦地開啟 IDE 或其他工具進行偵錯。`fixJson.js` 提供了偵錯提示功能，能夠在修復失敗或遇到語法錯誤時，精準指出錯誤發生的行號與位置，幫助你快速定位問題！

![fixJson.js logo](./assets/logo.svg)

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
* 🔑 首次登入 npm
```
npm login
```

* 📤 發佈 npm
📝 修改 package.json 的 version 後
```
npm publish
```
