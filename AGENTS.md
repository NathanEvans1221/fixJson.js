# fixJson.js 專案開發規範

## 專案概述

`fix-json-format` 是零執行期依賴的 Node.js 工具庫與 CLI，用來修復格式異常的 JSON 字串並在無法修復時回報錯誤位置。

- **環境需求**：Node.js `>=20.19.0`
- **主要檔案**：
  - `index.js`：CommonJS 核心修復邏輯
  - `index.mjs`：ESM wrapper（具名與預設匯出 `fix_json`）
  - `index.d.ts`：TypeScript 型別定義與 `returnObject` 函式重載
  - `bin/cli.js`：CLI 進入點（`fix-json-format`）
  - `assets/logo.svg`：README 橫幅圖示

## 文件同步規範

- `README.md`（英文預設版）、`README.zh-TW.md`（繁體中文）、`README.zh-CN.md`（簡體中文）與 `README.ja.md`（日文）**必須保持同步更新**。
- 凡是修改安裝方式、功能說明、環境需求、CLI 選項、API 範例、選項表、測試／檢查指令或發佈說明，必須在同一次變更中同時更新全部四份檔案。
- **更新日誌統一記錄於 `CHANGELOG.md`**（英文，Keep a Changelog 格式），四份 README 僅保留連結至 `./CHANGELOG.md`，不重複維護內文。
- 四份檔案頂部必須保留四向語言切換連結：
  - `README.md`：`English | [繁體中文](./README.zh-TW.md) | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md)`
  - `README.zh-TW.md`：`[English](./README.md) | 繁體中文 | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md)`
  - `README.zh-CN.md`：`[English](./README.md) | [繁體中文](./README.zh-TW.md) | 简体中文 | [日本語](./README.ja.md)`
  - `README.ja.md`：`[English](./README.md) | [繁體中文](./README.zh-TW.md) | [简体中文](./README.zh-CN.md) | 日本語`

## 開發與設計慣例

- **核心修復規則**：
  - 入口先走 `JSON.parse` 快速路徑，合法 JSON 原樣回傳不改動。
  - 空值欄位（例如 `{"currency":,"value":123}`、`{"name":}`）自動補成空字串 `""`。
  - 未加引號的大寫 `TRUE` / `FALSE` / `NULL` 自動轉小寫為合法 JSON 關鍵字。
  - 逗號清理與括號平衡須維持字串感知與 stack 開啟順序，不改動字串字面值與跳脫字元。
- **匯出與型別一致性**：修改 `index.js` 的匯出或選項時，必須同步檢查 `index.mjs`、`index.d.ts` 與 `bin/cli.js`。
- **發佈白名單**：`package.json` 的 `files` 採白名單管理（目前含 `index.js`、`index.mjs`、`index.d.ts`、`bin/`、`assets/logo.svg`）；新增執行期檔案或 README 靜態資產時須同步更新。
- **程式碼風格**：遵循 `.prettierrc.json` 與 `eslint.config.js`（ESLint 10 flat config，無 `;`、雙引號、2 空格縮排、`printWidth: 120`）。

## 驗證指令

變更完成後依範圍執行：

```bash
npm test             # Jest 單元測試 (index.test.js) 與 CLI 測試 (cli.test.js)
npm run test:legacy  # 舊版測試腳本 (test.js，已被 Jest 忽略)
npm run lint         # ESLint 檢查
npm run format:check # Prettier 格式檢查
npm pack --dry-run   # 調整 files 白名單或發佈前確認打包內容
```

## 版控與協作

- `.projectmem/` 已跨電腦共用：`config.toml`、`plan.md`、`PROJECT_MAP.md`、`summary.md` 與 `issues/` 納入版控；`events.jsonl`、`watch.pid`、`watch.log`、`structure.json` 與 `/.codegraph/` 由 `.gitignore` 排除。
- Commit 訊息採 `<type>(<scope>): <subject>` 格式，並使用繁體中文。
- GitHub Issue Type 使用 repo 既有選項：`task(任務)`、`bug(缺陷)`、`feature(功能)`；Labels 沿用既有英文名稱。
