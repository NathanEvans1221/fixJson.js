const { fix_json } = require("./index")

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
      expect(result).toEqual({ result: '{"name":"test"}', error: null })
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
})
