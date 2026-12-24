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

  test("--check 對合法 JSON 回傳 exit code 0 且不輸出修復結果", () => {
    const res = runCli(["--check"], '{"a":1,"ok":true}')
    expect(res.status).toBe(0)
    expect(res.stdout).toBe("")
    expect(res.stderr).toBe("")
  })

  test("--check 對異常 JSON 列出問題並回傳 exit code 1（不輸出修復結果）", () => {
    const res = runCli(["--check"], '{"items":[1,2,3')
    expect(res.status).toBe(1)
    expect(res.stdout).toBe("")
    expect(res.stderr).toContain("missing_closing_bracket")
    expect(res.stderr).toContain("missing_closing_brace")
  })

  test("--check 對無法修復的 JSON 輸出錯誤並回傳 exit code 1", () => {
    const res = runCli(["--check"], '{"a"::1}')
    expect(res.status).toBe(1)
    expect(res.stdout).toBe("")
    expect(res.stderr).toContain("JSON Syntax Error")
  })

  test("--report 輸出修復結果到 stdout 並將診斷清單印到 stderr", () => {
    const res = runCli(["--report"], '{"items":[1,2,3')
    expect(res.status).toBe(0)
    expect(JSON.parse(res.stdout)).toEqual({ items: [1, 2, 3] })
    expect(res.stderr).toContain("missing_closing_bracket")
    expect(res.stderr).toContain("missing_closing_brace")
  })

  test("--check 搭配 -o 時維持唯讀，不建立也不覆寫輸出檔案", () => {
    const newOut = path.join(tempDir, "should-not-exist.json")
    const resNew = runCli(["--check", "-o", newOut], "{name:test}")
    expect(resNew.status).toBe(1)
    expect(fs.existsSync(newOut)).toBe(false)

    const existingOut = path.join(tempDir, "existing.json")
    fs.writeFileSync(existingOut, "ORIGINAL", "utf8")
    const resExisting = runCli(["--check", "-o", existingOut], "{name:test}")
    expect(resExisting.status).toBe(1)
    expect(fs.readFileSync(existingOut, "utf8")).toBe("ORIGINAL")
  })

  test("--check 對合法多行 JSON 回傳 exit code 0", () => {
    const res = runCli(["--check"], '{\n  "a": 1,\n  "ok": true\n}')
    expect(res.status).toBe(0)
    expect(res.stdout).toBe("")
    expect(res.stderr).toBe("")
  })

  test("--check --no-fix-comma 停用補逗號並回報語法錯誤", () => {
    const res = runCli(["--check", "--no-fix-comma"], '{"a":1 "b":2}')
    expect(res.status).toBe(1)
    expect(res.stdout).toBe("")
    expect(res.stderr).toContain("JSON Syntax Error")
  })

  test("--pretty 預設以 2 空格縮排輸出", () => {
    const res = runCli(["--pretty"], "{name:test,items:[1,2]}")
    expect(res.status).toBe(0)
    expect(res.stdout.trimEnd()).toBe('{\n  "name": "test",\n  "items": [\n    1,\n    2\n  ]\n}')
  })

  test("--indent 4 與 --indent 0 正確控制縮排", () => {
    const res4 = runCli(["--indent", "4"], "{a:1}")
    expect(res4.status).toBe(0)
    expect(res4.stdout.trimEnd()).toBe('{\n    "a": 1\n}')

    const res0 = runCli(["--indent", "0"], '{\n  "a": 1,\n  "b": 2\n}')
    expect(res0.status).toBe(0)
    expect(res0.stdout.trimEnd()).toBe('{"a":1,"b":2}')

    const resOverride = runCli(["--pretty", "--indent", "4"], "{a:1}")
    expect(resOverride.status).toBe(0)
    expect(resOverride.stdout.trimEnd()).toBe('{\n    "a": 1\n}')
  })

  test("--indent 無效參數回傳非零 exit code", () => {
    for (const args of [
      ["--indent"],
      ["--indent", "-1"],
      ["--indent", "2.5"],
      ["--indent", "abc"],
      ["--indent", "11"],
    ]) {
      const res = runCli(args, "{a:1}")
      expect(res.status).toBe(1)
      expect(res.stderr).toContain("0 到 10 之間的整數")
    }
  })

  test("有語法錯誤時即使指定 --pretty 也不套用 JSON.stringify", () => {
    const res = runCli(["--pretty"], '{"a"::1}')
    expect(res.status).toBe(1)
    expect(res.stderr).toContain("JSON Syntax Error")
    expect(res.stdout.trim()).toBe('{"a"::1}')
  })
})
