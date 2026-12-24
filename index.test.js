const fs = require("fs")
const { builtinModules } = require("module")
const path = require("path")
const pkg = require("./package.json")
const { fix_json } = require("./index")

const ALLOWED_FIX_TYPES = new Set([
  "missing_opening_brace",
  "missing_opening_bracket",
  "missing_closing_brace",
  "missing_closing_bracket",
  "extra_closing_brace",
  "extra_closing_bracket",
  "missing_comma",
  "trailing_comma",
  "duplicate_comma",
  "unquoted_key",
  "unquoted_value",
  "empty_value",
  "uppercase_keyword",
  "single_quoted_string",
  "json_comment",
  "unescaped_newline",
])

function assertValidFixesSchema(fixes) {
  expect(Array.isArray(fixes)).toBe(true)
  for (const entry of fixes) {
    expect(ALLOWED_FIX_TYPES.has(entry.type)).toBe(true)
    expect(Number.isInteger(entry.line) && entry.line >= 1).toBe(true)
    expect(Number.isInteger(entry.column) && entry.column >= 1).toBe(true)
    expect(typeof entry.original).toBe("string")
    expect(typeof entry.fixed).toBe("string")
    expect(typeof entry.message).toBe("string")
    expect(entry.message.length).toBeGreaterThan(0)
  }
}

describe("fix_json", () => {
  describe("基本功能", () => {
    test("正常 JSON", () => {
      const { result, error } = fix_json('{"name":"test","value":123}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })

    test("缺少引號的 key", () => {
      const { result, error } = fix_json('{name:"test",value:123}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })

    test("空值欄位", () => {
      const { result, error } = fix_json('{"currency":,"value":123}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ currency: "", value: 123 })
    })

    test("null 值", () => {
      const { result, error } = fix_json('{"currency":null,"value":123}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ currency: null, value: 123 })
    })
  })

  describe("布林值", () => {
    test("布林值 true", () => {
      const { result, error } = fix_json('{"active":true,"value":123}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ active: true, value: 123 })
    })

    test("布林值 false", () => {
      const { result, error } = fix_json('{"active":false,"value":123}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ active: false, value: 123 })
    })
  })

  describe("數字欄位", () => {
    test("數字欄位", () => {
      const { result, error } = fix_json('{"count":123,"value":456}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ count: 123, value: 456 })
    })
  })

  describe("時間格式", () => {
    test("時間格式 ISO", () => {
      const { result, error } = fix_json('{"date":"2022-02-22T06:32:26.000Z"}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ date: "2022-02-22T06:32:26.000Z" })
    })

    test("時間格式 with space", () => {
      const { result, error } = fix_json('{"date":"2022-02-23 01:15:06.995"}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ date: "2022-02-23 01:15:06.995" })
    })
  })

  describe("IP 格式", () => {
    test("IP 格式", () => {
      const { result, error } = fix_json('{"ip":"::ffff:210.242.152.252"}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ ip: "::ffff:210.242.152.252" })
    })
  })

  describe("多行 JSON", () => {
    test("多行 JSON", () => {
      const input = `{
  "name": "test",
  "value": 123
}`
      const { result, error } = fix_json(input)
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })

    test("多行缺少逗號", () => {
      const input = `{
  "name": "test"
  "value": 123
}`
      const { result, error } = fix_json(input)
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })
  })

  describe("向後相容性", () => {
    test("回傳字串格式", () => {
      const result = fix_json('{"name":"test"}', { returnObject: false })
      expect(result).toBe('{"name":"test"}')
    })

    test("回傳物件格式 (預設)", () => {
      const result = fix_json('{"name":"test"}')
      expect(result).toEqual({ result: '{"name":"test"}', error: null, fixes: [] })
    })
  })

  describe("自動修復漏逗號", () => {
    test("自動修復漏逗號", () => {
      const { result, error } = fix_json('{"name":"test" "value":123}', { fixMissingComma: true })
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })

    test("關閉自動修復", () => {
      const { error } = fix_json('{"name":"test" "value":123}', { fixMissingComma: false })
      expect(error).not.toBeNull()
    })
  })

  describe("多餘逗號修復", () => {
    test("結尾多餘逗號", () => {
      const { result, error } = fix_json('{"name":"test","value":123,}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })

    test("多個多餘逗號", () => {
      const { result, error } = fix_json('{"name":"test",,"value":123,,}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })

    test("陣列多餘逗號", () => {
      const { result, error } = fix_json('{"items":[1,2,3,]}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ items: [1, 2, 3] })
    })
  })

  describe("括號修復", () => {
    test("缺少右括號", () => {
      const { result, error } = fix_json('{"name":"test","value":123')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })

    test("缺少左括號", () => {
      const { result, error } = fix_json('"name":"test","value":123}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })

    test("缺少右陣列括號", () => {
      const { result, error } = fix_json('{"items":[1,2,3')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ items: [1, 2, 3] })
    })

    test("缺少左陣列括號", () => {
      const { result, error } = fix_json("1,2,3]")
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual([1, 2, 3])
    })
  })

  describe("字串值缺少引號", () => {
    test("字串值缺少引號", () => {
      const { result, error } = fix_json("{name:test,value:123}")
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
    })
  })

  describe("錯誤處理", () => {
    test("無法修復的錯誤應回傳 error", () => {
      const { error } = fix_json('{"a"::1}')
      expect(error).not.toBeNull()
      expect(error).toContain("JSON Syntax Error")
    })

    test("無效輸入應回傳 error", () => {
      const { error } = fix_json("")
      expect(error).not.toBeNull()
    })

    test("錯誤訊息包含位置資訊", () => {
      const { error } = fix_json('{"name":"unterminated')
      expect(error).toContain("line")
      expect(error).toContain("column")
    })
  })

  describe("Issue #1 回歸測試", () => {
    test("跳脫字元與字串內結構字元在修復流程中不被破壞", () => {
      const input = '{"msg":"say \\"hi\\"","brace":"hello { world","comma":"a,} b","token":"0bottomLine0",}'
      const { result, error } = fix_json(input)
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({
        msg: 'say "hi"',
        brace: "hello { world",
        comma: "a,} b",
        token: "0bottomLine0",
      })
    })

    test("大寫布林與 NULL 自動轉小寫並保留型別", () => {
      const { result, error } = fix_json("{ok:TRUE,off:FALSE,empty:NULL,num:-12.5,arr:[TRUE,FALSE,NULL]}")
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({
        ok: true,
        off: false,
        empty: null,
        num: -12.5,
        arr: [true, false, null],
      })
    })

    test("未加引號的多筆日期、IP 與 URL 正確轉換", () => {
      const input =
        "{a:2022-02-22T06:32:26.000Z,b:2022-02-23 01:15:06.995,ip:::ffff:210.242.152.252,url:https://example.com:8080/a}"
      const { result, error } = fix_json(input)
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({
        a: "2022-02-22T06:32:26.000Z",
        b: "2022-02-23 01:15:06.995",
        ip: "::ffff:210.242.152.252",
        url: "https://example.com:8080/a",
      })
    })

    test("尾端空值欄位補成空字串", () => {
      const { result, error } = fix_json('{"name":}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "" })
    })

    test("未加引號 key 缺失逗號與中文 key 補逗號", () => {
      const { result, error } = fix_json('{姓名:小明 "age":20 "url":"https://a.com:80"}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ 姓名: "小明", age: 20, url: "https://a.com:80" })
    })

    test("Node 24 Unexpected token 錯誤仍包含 line 與 column", () => {
      const { error } = fix_json('{"a"::1}')
      expect(error).toContain("line")
      expect(error).toContain("column")
    })

    test("巢狀陣列與物件缺右括號依開啟順序補齊", () => {
      const { result, error } = fix_json('{"a":[{"b":1')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ a: [{ b: 1 }] })
    })

    test("Windows 跳脫路徑與保留字佔位符不被誤改", () => {
      const { result, error } = fix_json('{"path":"C:\\\\temp\\\\a.txt","tag":"@@ffff@1.2.3.4",}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ path: "C:\\temp\\a.txt", tag: "@@ffff@1.2.3.4" })
    })

    test("科學記號、負數與零值保留數字型別", () => {
      const { result, error } = fix_json("{sci:1.5e-3,neg:-0.25,zero:0}")
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ sci: 1.5e-3, neg: -0.25, zero: 0 })
    })
  })

  describe("Issue #17 fixes 診斷報告", () => {
    test("合法 JSON 回傳空 fixes 陣列", () => {
      const { result, error, fixes } = fix_json('{"name":"test","ok":true}')
      expect(error).toBeNull()
      expect(result).toBe('{"name":"test","ok":true}')
      expect(fixes).toEqual([])
    })

    test("無效輸入型別回傳空 fixes 陣列", () => {
      const { error, fixes } = fix_json("")
      expect(error).not.toBeNull()
      expect(fixes).toEqual([])
    })

    test("returnObject 為 false 時仍只回傳字串", () => {
      const result = fix_json("{name:test}", { returnObject: false })
      expect(typeof result).toBe("string")
      expect(result).toBe('{"name":"test"}')
    })

    test("明確指出缺少 ] 與 } 以及其他修補項目", () => {
      const input = "{name:test,active:TRUE,currency:,items:[1,2,3"
      const { result, error, fixes } = fix_json(input)
      expect(error).toBeNull()
      expect(result).toBe('{"name":"test","active":true,"currency":"","items":[1,2,3]}')

      const types = fixes.map((f) => f.type)
      expect(types).toContain("unquoted_key")
      expect(types).toContain("unquoted_value")
      expect(types).toContain("uppercase_keyword")
      expect(types).toContain("empty_value")
      expect(types).toContain("missing_closing_bracket")
      expect(types).toContain("missing_closing_brace")

      const closingBracketFix = fixes.find((f) => f.type === "missing_closing_bracket")
      const closingBraceFix = fixes.find((f) => f.type === "missing_closing_brace")
      expect(closingBracketFix).toMatchObject({
        line: 1,
        column: input.length + 1,
        original: "",
        fixed: "]",
        message: 'Missing closing bracket "]"',
      })
      expect(closingBraceFix).toMatchObject({
        line: 1,
        column: input.length + 1,
        original: "",
        fixed: "}",
        message: 'Missing closing brace "}"',
      })
    })

    test("記錄多餘逗號、連續逗號與缺少逗號的位置", () => {
      const input = '{\n  "a": 1\n  "b": 2,,\n  "c": 3,\n}'
      const { result, error, fixes } = fix_json(input)
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ a: 1, b: 2, c: 3 })

      expect(fixes.find((f) => f.type === "missing_comma")).toMatchObject({ line: 3, column: 3 })
      expect(fixes.find((f) => f.type === "duplicate_comma")).toMatchObject({ line: 3, column: 9 })
      expect(fixes.find((f) => f.type === "trailing_comma")).toMatchObject({ line: 4, column: 9 })
    })

    test("記錄缺少開頭左陣列括號", () => {
      const { result, error, fixes } = fix_json("1,2,3]")
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual([1, 2, 3])
      assertValidFixesSchema(fixes)
      expect(fixes.find((f) => f.type === "missing_opening_bracket")).toMatchObject({
        line: 1,
        column: 6,
        fixed: "[",
      })
    })

    test("記錄缺少開頭左大括號", () => {
      const { result, error, fixes } = fix_json('"name":"test","value":123}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test", value: 123 })
      assertValidFixesSchema(fixes)
      expect(fixes).toEqual([
        {
          type: "missing_opening_brace",
          line: 1,
          column: 1,
          original: "",
          fixed: "{",
          message: 'Missing opening brace "{"',
        },
      ])
    })

    test("交錯括號錯誤明確回報缺少右陣列括號", () => {
      const { result, error, fixes } = fix_json('{"items":[1,2,3}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ items: [1, 2, 3] })
      assertValidFixesSchema(fixes)
      expect(fixes.find((f) => f.type === "missing_closing_bracket")).toMatchObject({
        line: 1,
        column: 16,
        fixed: "]",
        message: 'Missing closing bracket "]"',
      })
    })

    test("陣列開頭多餘逗號記錄 duplicate_comma", () => {
      const { result, error, fixes } = fix_json("[,1,2,3]")
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual([1, 2, 3])
      assertValidFixesSchema(fixes)
      expect(fixes).toHaveLength(1)
      expect(fixes[0]).toMatchObject({
        type: "duplicate_comma",
        line: 1,
        column: 2,
      })
    })

    test("字串內容不會觸發假陽性 fixes", () => {
      const { result, error, fixes } = fix_json('{"msg":"{name:test,ok:TRUE,items:[1,2,3",}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ msg: "{name:test,ok:TRUE,items:[1,2,3" })
      assertValidFixesSchema(fixes)
      expect(fixes).toHaveLength(1)
      expect(fixes[0].type).toBe("trailing_comma")
    })

    test("輸入開頭有空白與換行時保留原始行號與欄號", () => {
      const { result, error, fixes } = fix_json("\n  {name:1}\n")
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: 1 })
      assertValidFixesSchema(fixes)
      expect(fixes[0]).toMatchObject({
        type: "unquoted_key",
        line: 2,
        column: 4,
      })
    })

    test("多行無法修復的錯誤回報實際行號", () => {
      const { error } = fix_json('{\n  "a": 1,\n  "b": :2\n}')
      expect(error).toContain("line 3")
    })

    test("所有範例修復項目皆符合 fixes schema 不變量", () => {
      const inputs = [
        "{name:test,active:TRUE,currency:,items:[1,2,3",
        '{\n  "a": 1\n  "b": 2,,\n  "c": 3,\n}',
        '"name":"test","value":123}',
        "1,2,3]",
      ]
      for (const input of inputs) {
        const { fixes } = fix_json(input)
        assertValidFixesSchema(fixes)
      }
    })
  })

  describe("零依賴與發佈白名單守護測試", () => {
    const builtins = new Set(builtinModules.map((m) => m.replace(/^node:/, "")))

    test("package.json 無任何執行期依賴", () => {
      expect(pkg.dependencies).toBeUndefined()
      expect(pkg.optionalDependencies).toBeUndefined()
      expect(pkg.peerDependencies).toBeUndefined()
    })

    test("執行期檔案僅引用 Node 內建模組或專案相對路徑", () => {
      const runtimeFiles = ["index.js", "index.mjs", "bin/cli.js"]
      const importRegex = /(?:require\(\s*["']([^"']+)["']\s*\)|import\s+(?:[\s\S]*?\s+from\s+)?["']([^"']+)["'])/g

      for (const relPath of runtimeFiles) {
        const source = fs.readFileSync(path.join(__dirname, relPath), "utf8")
        let match
        while ((match = importRegex.exec(source)) !== null) {
          const specifier = match[1] || match[2]
          const isRelative = specifier.startsWith("./") || specifier.startsWith("../")
          const normalized = specifier.replace(/^node:/, "")
          expect(isRelative || builtins.has(normalized)).toBe(true)
        }
      }
    })

    test("package.json files 白名單包含所有執行期必要檔案", () => {
      for (const required of ["index.js", "index.mjs", "index.d.ts", "bin/", "assets/logo.svg"]) {
        expect(pkg.files).toContain(required)
      }
    })
  })

  describe("Issue #12 邊界修復回歸測試", () => {
    test("單引號字串轉換為雙引號並保留內部引號與跳脫", () => {
      const { result, error, fixes } = fix_json("{'name':'O\\'Brien','msg':'say \"hi\"','ok':true}")
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "O'Brien", msg: 'say "hi"', ok: true })
      assertValidFixesSchema(fixes)
      expect(fixes.filter((f) => f.type === "single_quoted_string").length).toBeGreaterThanOrEqual(4)
    })

    test("移除 JSONC 行註解與區塊註解且不影響字串內 URL", () => {
      const input = '{\n  // header comment\n  "url": "https://example.com/a/*b*/c", /* inline */\n  "name": "test"\n}'
      const { result, error, fixes } = fix_json(input)
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ url: "https://example.com/a/*b*/c", name: "test" })
      assertValidFixesSchema(fixes)
      expect(fixes.filter((f) => f.type === "json_comment")).toHaveLength(2)
    })

    test("未加引號物件值後方的行註解可正確移除", () => {
      const { result, error, fixes } = fix_json("{name:test // trailing note\n}")
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ name: "test" })
      assertValidFixesSchema(fixes)
      expect(fixes.some((f) => f.type === "json_comment")).toBe(true)
    })

    test("雙引號字串內未跳脫換行轉為合法跳脫", () => {
      const { result, error, fixes } = fix_json('{"a":"line1\nline2","b":"win\r\nend"}')
      expect(error).toBeNull()
      expect(JSON.parse(result)).toEqual({ a: "line1\nline2", b: "win\r\nend" })
      assertValidFixesSchema(fixes)
      expect(fixes.filter((f) => f.type === "unescaped_newline")).toHaveLength(2)
    })

    test("移除外層已閉合後的冗餘結尾括號且保留缺少開頭括號修復", () => {
      const extraBrace = fix_json('{"a":1}}')
      expect(extraBrace.error).toBeNull()
      expect(JSON.parse(extraBrace.result)).toEqual({ a: 1 })
      assertValidFixesSchema(extraBrace.fixes)
      expect(extraBrace.fixes).toEqual([
        {
          type: "extra_closing_brace",
          line: 1,
          column: 8,
          original: "}",
          fixed: "",
          message: 'Removed extra closing brace "}"',
        },
      ])

      const extraBracket = fix_json("[1,2]]")
      expect(extraBracket.error).toBeNull()
      expect(JSON.parse(extraBracket.result)).toEqual([1, 2])
      assertValidFixesSchema(extraBracket.fixes)
      expect(extraBracket.fixes[0].type).toBe("extra_closing_bracket")

      const missingOpen = fix_json('"name":"test","value":123}')
      expect(missingOpen.error).toBeNull()
      expect(JSON.parse(missingOpen.result)).toEqual({ name: "test", value: 123 })
    })
  })
})
