#!/usr/bin/env node

const path = require("path")
const fs = require("fs")
const { fix_json } = require(path.join(__dirname, ".."))

const args = process.argv.slice(2)
let showHelp = false
let showVersion = false
let outputFile = null
let inputFile = null
let readFromStdin = false
let fixMissingComma = true
let checkOnly = false
let showReport = false
let pretty = false
let indent = null

for (let i = 0; i < args.length; i++) {
  const arg = args[i]
  if (arg === "-h" || arg === "--help") {
    showHelp = true
  } else if (arg === "-v" || arg === "--version") {
    showVersion = true
  } else if (arg === "--no-fix-comma") {
    fixMissingComma = false
  } else if (arg === "--check") {
    checkOnly = true
  } else if (arg === "--report") {
    showReport = true
  } else if (arg === "--pretty") {
    pretty = true
  } else if (arg === "--indent") {
    const nextArg = args[i + 1]
    if (!nextArg || !/^\d+$/.test(nextArg) || Number(nextArg) > 10) {
      console.error(`錯誤: 選項 "${arg}" 需要 0 到 10 之間的整數`)
      process.exit(1)
    }
    indent = Number(nextArg)
    i++
  } else if (arg === "-o" || arg === "--output") {
    const nextArg = args[i + 1]
    if (!nextArg || nextArg.startsWith("-")) {
      console.error(`錯誤: 選項 "${arg}" 需要指定輸出檔案路徑`)
      process.exit(1)
    }
    outputFile = nextArg
    i++
  } else if (arg === "-") {
    if (inputFile) {
      console.error("錯誤: 不可同時指定輸入檔案與標準輸入 (-)")
      process.exit(1)
    }
    readFromStdin = true
  } else if (arg.startsWith("-")) {
    console.error(`錯誤: 未知的選項 "${arg}"`)
    process.exit(1)
  } else {
    if (readFromStdin || inputFile) {
      console.error(`錯誤: 多餘的輸入參數 "${arg}"`)
      process.exit(1)
    }
    inputFile = arg
  }
}

if (showVersion) {
  const pkg = require(path.join(__dirname, "..", "package.json"))
  console.log(pkg.version)
  process.exit(0)
}

if (showHelp) {
  console.log(`fix-json-format - 修正不正常的 json 資料格式

用法: fix-json-format [選項] [檔案]

選項:
  -h, --help         顯示說明
  -v, --version      顯示版本
  -o, --output       輸出到檔案
  --no-fix-comma     停用自動修復漏逗號
  --check            唯讀檢測，列出問題並在有錯誤或需修復時回傳 exit code 1
  --report           輸出修復結果並將診斷清單印到 stderr
  --pretty           以 2 空格縮排格式化輸出
  --indent <n>       以 n 空格（0-10）縮排格式化輸出
  -                  從標準輸入讀取

範例:
  fix-json-format input.json
  cat input.json | fix-json-format
  cat input.json | fix-json-format -
  fix-json-format input.json -o output.json
  fix-json-format input.json --no-fix-comma
  fix-json-format input.json --check
  fix-json-format input.json --report
  fix-json-format input.json --pretty
  fix-json-format input.json --indent 4`)
  process.exit(0)
}

function writeOutput(filePath, content) {
  if (!filePath) {
    console.log(content)
    return true
  }
  try {
    fs.writeFileSync(filePath, content, "utf8")
    return true
  } catch (e) {
    console.error(`錯誤: 無法寫入檔案 "${filePath}" (${e.message})`)
    return false
  }
}

let input

if (inputFile) {
  try {
    input = fs.readFileSync(inputFile, "utf8")
  } catch (_e) {
    console.error(`錯誤: 無法讀取檔案 "${inputFile}"`)
    process.exit(1)
  }
} else if (readFromStdin) {
  try {
    input = fs.readFileSync(0, "utf8")
  } catch (e) {
    console.error(`錯誤: 無法讀取標準輸入 (${e.message})`)
    process.exit(1)
  }
} else {
  if (process.stdin.isTTY) {
    console.error("錯誤: 請提供輸入檔案或使用標準輸入")
    process.exit(1)
  }
  input = fs.readFileSync(0, "utf8")
}

function printFixesReport(fixes) {
  for (const fix of fixes) {
    console.error(`${fix.line}:${fix.column} [${fix.type}] ${fix.message}`)
  }
}

const { result, error, fixes } = fix_json(input, { fixMissingComma })

if (checkOnly) {
  if (fixes.length > 0) {
    printFixesReport(fixes)
  }
  if (error) {
    console.error(error)
  }
  process.exit(fixes.length > 0 || error ? 1 : 0)
}

if (showReport && fixes.length > 0) {
  printFixesReport(fixes)
}

if (error) {
  console.error(error)
  writeOutput(outputFile, result)
  process.exit(1)
}

const resolvedIndent = indent !== null ? indent : pretty ? 2 : null
const output = resolvedIndent !== null ? JSON.stringify(JSON.parse(result), null, resolvedIndent) : result

if (!writeOutput(outputFile, output)) {
  process.exit(1)
}
