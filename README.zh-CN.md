[English](./README.md) | [繁體中文](./README.zh-TW.md) | 简体中文 | [日本語](./README.ja.md)

# 🛠️ fixJson.js
✨ 修复不正常的 JSON 数据格式，并提供清晰的错误定位功能！ 🧹

> 💡 **核心优势：** 当你遇到格式错误的 JSON 导致解析失败时，不需要再打开 IDE 或其他工具进行调试。`fixJson.js` 提供了调试提示功能，能够在修复失败或遇到语法错误时，准确指出错误发生的行号与位置，帮助你快速定位问题！

![fixJson.js logo](./assets/logo.svg)

# 📦 安装
```bash
npm install fix-json-format
```

# ✨ 功能
- 合法 JSON 快速路径（原样返回，避免改动已有数据与类型）
- 修复缺少引号的 key/value（含未加引号的中文 key）
- 修复缺少逗号（支持 `fixMissingComma` / `--no-fix-comma` 开关）
- 修复多余与连续逗号（仅处理结构层，不误改字符串内容）
- 修复不平衡括号（使用 stack 按开启顺序补齐，不误改字符串内容）
- 空值字段自动补成空字符串 `""`
- 支持 `null` / `true` / `false`（未加引号的大写 `NULL` / `TRUE` / `FALSE` 自动转小写）
- 支持数字字段（含负数、小数与科学计数法）
- 支持时间格式（ISO/常规格式）、IPv6 格式（`::ffff:x.x.x.x`）与 URL
- 完整保留转义字符与字符串内容（如 `\"`、`\\`、Windows 路径）
- 支持多行 JSON
- **错误提示** - 修复失败时显示错误行号、列号与上下文（兼容 Node.js 24 V8 错误信息）
- **TypeScript 支持** - 完整类型定义与 `returnObject` 函数重载
- **ESM/CommonJS 支持** - 通过独立 `index.mjs` wrapper 完整支持具名导出与默认导出
- **CLI 工具** - 命令行界面

# 📋 环境需求
- Node.js `>=20.19.0`

# 📝 示例

## CLI 命令行
```bash
# 从文件读取
fix-json-format input.json

# 从标准输入读取（隐式管道或显式 -）
cat input.json | fix-json-format
cat input.json | fix-json-format -

# 输出到文件
fix-json-format input.json -o output.json

# 停用自动修复漏逗号
fix-json-format input.json --no-fix-comma

# 显示帮助
fix-json-format --help
```

## CommonJS
```javascript
const { fix_json } = require("fix-json-format")
```

## ESM / TypeScript
```javascript
import { fix_json } from "fix-json-format"
// 或默认导出
import fixJson from "fix-json-format"
```

## 使用方式
```javascript
// 返回对象格式（默认）- 包含错误信息
const { result, error } = fix_json(str)
if (error) {
  console.error(error)
  // 输出: JSON Syntax Error at line 1, column 10: ...
}

// 向后兼容 - 返回字符串（TypeScript 会自动推导为 string）
const strResult = fix_json(str, { returnObject: false })
```

# ⚙️ 选项
| 参数 | 类型 | 默认 | 说明 |
|------|------|------|------|
| returnObject | boolean | true | 返回 `{ result, error }` 对象，设为 false 返回字符串 |
| fixMissingComma | boolean | true | 自动修复漏逗号 |

# 🧪 测试与检查
```bash
npm test             # Jest 单元与 CLI 测试
npm run test:legacy  # 原有测试脚本 (test.js)
npm run lint         # ESLint 检查
npm run format:check # Prettier 格式检查
```

## CLI 测试
```bash
# 本地开发测试
npm link                    # 链接本地命令
fix-json-format --version   # 显示版本
fix-json-format --help      # 显示帮助
echo '{name:"test"}' | fix-json-format  # 修复 JSON

# 或直接使用 npx（无需安装）
npx fix-json-format --version
echo '{name:"test"}' | npx fix-json-format
```

# 📋 更新日志

## v1.1.1
- 将 `README.md` 切换为英文默认版，并新增 `README.zh-TW.md`（繁体中文）、`README.zh-CN.md`（简体中文）与 `README.ja.md`（日文）及双向语言切换链接
- 新增 `AGENTS.md`，规范多语言 README 同步与项目开发惯例

## v1.1.0
- 重构 `fix_json` 核心解析为 `JSON.parse` 快速路径 + 字符串感知扫描器 + stack 括号平衡，保留转义字符与字符串内容，空值字段补成 `""`，大写 `TRUE` / `FALSE` / `NULL` 自动转小写，并兼容 Node.js 24 V8 错误信息位置推算（#1 / PR #6）
- 新增 `index.mjs` wrapper 修复 ESM 默认导出，并于 `index.d.ts` 补上函数重载（#2 / PR #8）
- 排除 `test.js` 与 Jest 冲突、修复假阳性判定、整理冲突测试并补齐边界测试（#3 / PR #7）
- 增强 CLI（显式 `-`、拒绝未知选项与缺少 `-o` 参数、写文件 `try/catch`、`--no-fix-comma`）并新增 `cli.test.js`（#4 / PR #9）
- 补齐 `package.json` 的 `files` 白名单与 `engines.node`（`>=20.19.0`），迁移至 ESLint 10 flat config、Prettier 与 GitHub Actions CI（#5 / PR #10）

## v1.0.3
- 新增 CLI 命令行工具

## v1.0.2
- 新增 TypeScript 类型定义 (.d.ts)
- 新增 ESM 模块支持
- 同步版本号

## v1.0.1
- 新增多余逗号自动修复
- 新增不平衡括号自动修复
- 新增字符串值缺少引号修复
- 性能优化 (Stage 分组 + 替换表)

## v1.0.0
- 初始版本
- 修复缺少引号的 key/value
- 修复缺少逗号
- 修复空值字段
- 支持 null/true/false 布尔值
- 支持数字字段
- 支持时间格式
- 支持 IP 格式
- 支持多行 JSON
- 错误提示功能

# 🚀 npm 版本发布
* 🔑 首次登录 npm
```bash
npm login
```

* 📤 发布 npm
📝 修改 package.json 的 version 后
```bash
npm publish
```
