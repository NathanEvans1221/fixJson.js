const JSON_NUMBER_REGEX = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/

/**
 * 格式化 json 字串
 *
 * @param {string} str
 * @param {object} options
 * @param {boolean} options.returnObject - 回傳物件格式 { result, error }，預設 true
 * @param {boolean} options.fixMissingComma - 自動修復漏逗號，預設 true
 * @returns {string | { result: string, error: string | null }}
 */
function fix_json(str, options = {}) {
  const { returnObject = true, fixMissingComma = true } = options

  if (!str || typeof str !== "string") {
    const error = "Input is not a valid string"
    return returnObject ? { result: str, error } : str
  }

  const trimmed = str.trim()

  // 合法 JSON 直接回傳，避免正則或掃描過程意外改動原始資料與型別
  try {
    JSON.parse(trimmed)
    return returnObject ? { result: trimmed, error: null } : trimmed
  } catch (_) {
    // 繼續進入修復流程
  }

  const repaired = repairJsonString(trimmed, fixMissingComma)

  let error = null
  try {
    JSON.parse(repaired)
  } catch (e) {
    error = parseJsonError(e.message, repaired)
  }

  return returnObject ? { result: repaired, error } : repaired
}

function isWhitespace(char) {
  return char === " " || char === "\t" || char === "\n" || char === "\r"
}

function readWhitespace(str, start) {
  let i = start
  while (i < str.length && isWhitespace(str[i])) {
    i++
  }
  return i
}

/**
 * 讀取雙引號字串，完整保留跳脫字元內容
 * @param {string} str
 * @param {number} start
 * @returns {{ raw: string, end: number, closed: boolean }}
 */
function readQuotedString(str, start) {
  let i = start + 1
  while (i < str.length) {
    const char = str[i]
    if (char === "\\") {
      i += 2
      continue
    }
    if (char === '"') {
      return { raw: str.slice(start, i + 1), end: i + 1, closed: true }
    }
    i++
  }
  return { raw: str.slice(start), end: str.length, closed: false }
}

function formatScalarToken(raw) {
  const lower = raw.toLowerCase()
  if (lower === "true" || lower === "false" || lower === "null") {
    return lower
  }
  if (JSON_NUMBER_REGEX.test(raw)) {
    return raw
  }
  return JSON.stringify(raw)
}

/**
 * 檢查起始位置是否像「key:」結構（用來判斷是否漏掉開頭的 {）
 * @param {string} str
 * @param {number} start
 * @returns {boolean}
 */
function looksLikeObjectKeyStart(str, start) {
  let i = readWhitespace(str, start)
  if (i >= str.length) return false

  if (str[i] === '"') {
    const quoted = readQuotedString(str, i)
    if (!quoted.closed) return false
    i = readWhitespace(str, quoted.end)
    return str[i] === ":"
  }

  if (str[i] === "{" || str[i] === "[" || str[i] === "}" || str[i] === "]" || str[i] === ":" || str[i] === ",") {
    return false
  }

  while (
    i < str.length &&
    !isWhitespace(str[i]) &&
    str[i] !== ":" &&
    str[i] !== "," &&
    str[i] !== "}" &&
    str[i] !== "]" &&
    str[i] !== '"'
  ) {
    i++
  }
  i = readWhitespace(str, i)
  return str[i] === ":"
}

/**
 * 字串感知的 JSON 修復掃描器，並以 stack 維持括號開啟順序
 * @param {string} str
 * @param {boolean} fixMissingComma
 * @returns {string}
 */
function repairJsonString(str, fixMissingComma) {
  const stack = []
  let prefix = ""
  let output = ""
  let i = 0

  const topFrame = () => stack[stack.length - 1]

  const closeTop = () => {
    const frame = stack.pop()
    output += frame.kind === "{" ? "}" : "]"
    if (stack.length > 0) {
      topFrame().state = "afterValue"
    }
  }

  const handleCloseChar = (closer) => {
    const targetKind = closer === "}" ? "{" : "["
    let matchIndex = -1
    for (let j = stack.length - 1; j >= 0; j--) {
      if (stack[j].kind === targetKind) {
        matchIndex = j
        break
      }
    }

    if (matchIndex === -1) {
      prefix = targetKind + prefix
      output += closer
      return
    }

    while (stack.length - 1 > matchIndex) {
      closeTop()
    }
    closeTop()
  }

  // 若輸入直接以 key: value 開頭，先補上左大括號
  if (looksLikeObjectKeyStart(str, 0)) {
    stack.push({ kind: "{", state: "key" })
    output += "{"
  }

  while (i < str.length) {
    const wsEnd = readWhitespace(str, i)
    const ws = str.slice(i, wsEnd)
    i = wsEnd

    if (i >= str.length) {
      output += ws
      break
    }

    const char = str[i]
    const frame = topFrame()

    if (!frame) {
      if (char === "{") {
        output += ws + "{"
        stack.push({ kind: "{", state: "key" })
        i++
        continue
      }
      if (char === "[") {
        output += ws + "["
        stack.push({ kind: "[", state: "value" })
        i++
        continue
      }
      if (char === "}" || char === "]") {
        output += ws
        handleCloseChar(char)
        i++
        continue
      }
      if (char === '"') {
        const quoted = readQuotedString(str, i)
        output += ws + quoted.raw
        i = quoted.end
        continue
      }
      output += ws + char
      i++
      continue
    }

    if (frame.state === "key") {
      if (char === "}") {
        output += ws
        handleCloseChar("}")
        i++
        continue
      }
      if (char === "]") {
        output += ws
        handleCloseChar("]")
        i++
        continue
      }
      if (char === ",") {
        // 略過物件開頭或連續的多餘逗號
        output += ws
        i++
        continue
      }
      if (char === ":") {
        output += ws + ":"
        frame.state = "value"
        i++
        continue
      }
      if (char === '"') {
        const quoted = readQuotedString(str, i)
        output += ws + quoted.raw
        frame.state = quoted.closed ? "colon" : "afterValue"
        i = quoted.end
        continue
      }

      const keyStart = i
      while (
        i < str.length &&
        !isWhitespace(str[i]) &&
        str[i] !== ":" &&
        str[i] !== "," &&
        str[i] !== "}" &&
        str[i] !== "]" &&
        str[i] !== '"'
      ) {
        i++
      }
      const rawKey = str.slice(keyStart, i)
      output += ws + JSON.stringify(rawKey)
      frame.state = "colon"
      continue
    }

    if (frame.state === "colon") {
      if (char === ":") {
        output += ws + ":"
        frame.state = "value"
        i++
        continue
      }
      if (char === "}" || char === "]") {
        output += ws
        handleCloseChar(char)
        i++
        continue
      }
      // 缺少冒號時不強行猜測，交由 JSON.parse 回報明確錯誤
      output += ws + char
      i++
      continue
    }

    if (frame.state === "value") {
      if (char === "{") {
        output += ws + "{"
        stack.push({ kind: "{", state: "key" })
        i++
        continue
      }
      if (char === "[") {
        output += ws + "["
        stack.push({ kind: "[", state: "value" })
        i++
        continue
      }
      if (char === "}" || char === "]") {
        if (frame.kind === "{") {
          output += '""'
        }
        output += ws
        handleCloseChar(char)
        i++
        continue
      }
      if (char === ",") {
        if (frame.kind === "{") {
          // 空值欄位自動補成空字串
          output += '""'
          frame.state = "afterValue"
        } else {
          output += ws
          i++
        }
        continue
      }
      if (char === ":" && !/^::[0-9a-fA-F]/.test(str.slice(i))) {
        output += ws + ":"
        i++
        continue
      }
      if (char === '"') {
        const quoted = readQuotedString(str, i)
        output += ws + quoted.raw
        frame.state = "afterValue"
        i = quoted.end
        continue
      }

      const valueStart = i
      if (frame.kind === "{") {
        // 物件的未加引號純量值允許含冒號與空白（例如時間、IP、URL），遇結構字元或換行才結束
        while (
          i < str.length &&
          str[i] !== "," &&
          str[i] !== "}" &&
          str[i] !== "]" &&
          str[i] !== "\n" &&
          str[i] !== "\r"
        ) {
          if (str[i] === '"' && i > valueStart && isWhitespace(str[i - 1]) && looksLikeObjectKeyStart(str, i)) {
            break
          }
          i++
        }
      } else {
        while (
          i < str.length &&
          !isWhitespace(str[i]) &&
          str[i] !== "," &&
          str[i] !== "}" &&
          str[i] !== "]" &&
          str[i] !== '"'
        ) {
          i++
        }
      }

      const rawSlice = str.slice(valueStart, i)
      const rawValue = rawSlice.trimEnd()
      const trailingWs = rawSlice.slice(rawValue.length)
      output += ws + formatScalarToken(rawValue) + trailingWs
      frame.state = "afterValue"
      continue
    }

    // frame.state === "afterValue"
    if (char === ",") {
      let lastCommaEnd = i + 1
      let lookahead = readWhitespace(str, lastCommaEnd)
      let trailingWs = str.slice(lastCommaEnd, lookahead)
      while (lookahead < str.length && str[lookahead] === ",") {
        lastCommaEnd = lookahead + 1
        lookahead = readWhitespace(str, lastCommaEnd)
        trailingWs = str.slice(lastCommaEnd, lookahead)
      }

      if (lookahead >= str.length || str[lookahead] === "}" || str[lookahead] === "]") {
        // 移除物件或陣列結尾的單一或連續多餘逗號
        output += ws + trailingWs
        i = lookahead
        continue
      }

      output += ws + ","
      frame.state = frame.kind === "{" ? "key" : "value"
      i = lastCommaEnd
      continue
    }

    if (char === "}" || char === "]") {
      output += ws
      handleCloseChar(char)
      i++
      continue
    }

    // 缺少逗號時依選項決定是否自動補上
    output += fixMissingComma ? "," + ws : ws
    frame.state = frame.kind === "{" ? "key" : "value"
  }

  // 若輸入停在物件冒號後方，先補空字串再依開啟順序補齊括號
  if (stack.length > 0 && topFrame().kind === "{" && topFrame().state === "value") {
    output += '""'
  }
  while (stack.length > 0) {
    closeTop()
  }

  return prefix + output
}

/**
 * 依據 V8 錯誤訊息推算錯誤位置（支援舊版 position N 與 Node 24 片段格式）
 * @param {string} message
 * @param {string} str
 * @returns {number}
 */
function findErrorPosition(message, str) {
  const posMatch = message.match(/position (\d+)/)
  if (posMatch) {
    return parseInt(posMatch[1], 10)
  }

  // Node 24 的 Unexpected token 訊息可能不含 position，改由片段反查
  const snippetMatch = message.match(
    /^Unexpected token '((?:\\'|[^'])+)', (\.\.\.)?"([\s\S]*?)"(\.\.\.)? is not valid JSON$/
  )
  if (!snippetMatch) {
    return -1
  }

  const token = snippetMatch[1]
  const rawSnippet = snippetMatch[3]
  if (!rawSnippet) {
    return -1
  }

  const firstIdx = str.indexOf(rawSnippet)
  if (firstIdx === -1 || str.indexOf(rawSnippet, firstIdx + 1) !== -1) {
    return -1
  }

  const tokenIdx = rawSnippet.indexOf(token)
  return tokenIdx === -1 ? firstIdx : firstIdx + tokenIdx
}

/**
 * 解析 JSON 錯誤訊息
 * @param {string} message
 * @param {string} str
 * @returns {string}
 */
function parseJsonError(message, str) {
  const pos = findErrorPosition(message, str)
  if (pos >= 0) {
    const lines = str.substring(0, pos).split("\n")
    const line = lines.length
    const column = lines[lines.length - 1].length + 1
    const contextStart = Math.max(0, pos - 20)
    const contextEnd = Math.min(str.length, pos + 20)
    const context = str.substring(contextStart, contextEnd).replace(/\n/g, "\\n")
    return `JSON Syntax Error at line ${line}, column ${column}: ${message}\nContext: ...${context}...`
  }
  return `JSON Syntax Error: ${message}`
}

module.exports = { fix_json }
module.exports.default = fix_json
