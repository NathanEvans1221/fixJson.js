const { spawnSync } = require("child_process")
const fs = require("fs")
const os = require("os")
const path = require("path")
const pkg = require("./package.json")

const CLI_PATH = path.join(__dirname, "bin", "cli.js")

function runCli(args = [], input) {
  return spawnSync(process.execPath, [CLI_PATH, ...args], {
    input,
    encoding: "utf8",
  })
}

describe("CLI (bin/cli.js)", () => {
  let tempDir

  beforeAll(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "fix-json-cli-"))
  })

  afterAll(() => {
    fs.rmSync(tempDir, { recursive: true, force: true })
  })

  test("--version 回傳套件版本", () => {
    const res = runCli(["--version"])
    expect(res.status).toBe(0)
    expect(res.stdout.trim()).toBe(pkg.version)
  })

  test("--help 顯示選項說明（含 --no-fix-comma）", () => {
    const res = runCli(["--help"])
    expect(res.status).toBe(0)
    expect(res.stdout).toContain("--no-fix-comma")
    expect(res.stdout).toContain("從標準輸入讀取")
  })

  test("從標準輸入（隱含管線）修復 JSON", () => {
    const res = runCli([], '{name:"test" value:123}')
    expect(res.status).toBe(0)
    expect(JSON.parse(res.stdout)).toEqual({ name: "test", value: 123 })
  })

  test("從標準輸入（顯式 -）修復 JSON", () => {
    const res = runCli(["-"], "{name:test,ok:TRUE}")
    expect(res.status).toBe(0)
    expect(JSON.parse(res.stdout)).toEqual({ name: "test", ok: true })
  })

  test("讀取檔案並以 -o 輸出到指定檔案", () => {
    const inputPath = path.join(tempDir, "in.json")
    const outputPath = path.join(tempDir, "out.json")
    fs.writeFileSync(inputPath, '{name:"file",count:1,}', "utf8")

    const res = runCli([inputPath, "-o", outputPath])
    expect(res.status).toBe(0)
    expect(JSON.parse(fs.readFileSync(outputPath, "utf8"))).toEqual({ name: "file", count: 1 })
  })

  test("--no-fix-comma 停用漏逗號自動修復並回傳非零 exit code", () => {
    const res = runCli(["--no-fix-comma"], '{"name":"test" "value":123}')
    expect(res.status).toBe(1)
    expect(res.stderr).toContain("JSON Syntax Error")
  })

  test("未知選項回傳非零 exit code", () => {
    const res = runCli(["--unknown"])
    expect(res.status).toBe(1)
    expect(res.stderr).toContain("未知的選項")
  })

  test("-o 缺少參數值時回傳非零 exit code", () => {
    const missingEnd = runCli(["-o"])
    expect(missingEnd.status).toBe(1)
    expect(missingEnd.stderr).toContain("需要指定輸出檔案路徑")

    const nextIsFlag = runCli(["-o", "--help"])
    expect(nextIsFlag.status).toBe(1)
    expect(nextIsFlag.stderr).toContain("需要指定輸出檔案路徑")
  })

  test("同時指定輸入檔案與 - 時回傳非零 exit code", () => {
    const inputPath = path.join(tempDir, "both.json")
    fs.writeFileSync(inputPath, '{"a":1}', "utf8")

    const res = runCli([inputPath, "-"])
    expect(res.status).toBe(1)
    expect(res.stderr).toContain("不可同時指定")
  })

  test("輸出路徑無法寫入時回報簡潔錯誤訊息並回傳非零 exit code", () => {
    const badOutput = path.join(tempDir, "non-existent-dir", "out.json")
    const res = runCli(["-o", badOutput], '{"a":1}')
    expect(res.status).toBe(1)
    expect(res.stderr).toContain("無法寫入檔案")
    expect(res.stderr).not.toContain("at Object.")
  })
})
