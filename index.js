const JSON_NUMBER_REGEX = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/

/**
 * 格式化 json 字串
 *
 * @param {string} str
 * @param {object} options
 * @param {boolean} options.returnObject - 回傳物件格式 { result, error, fixes }，預設 true
 * @param {boolean} options.fixMissingComma - 自動修復漏逗號，預設 true
 * @returns {string | { result: string, error: string | null, fixes: Array<{ type: string, line: number, column: number, original: string, fixed: string, message: string }> }}
 */
function fix_json(str, options = {}) {
  const { returnObject = true, fixMissingComma = true } = options

  if (!str || typeof str !== "string") {
    const error = "Input is not a valid string"
    return returnObject ? { result: str, error, fixes: [] } : str
  }

  const leadingEnd = readWhitespace(str, 0)
  const baseOffset = positionToLineColumn(str, leadingEnd)
  const trimmed = str.trim()

  // 合法 JSON 直接回傳，避免正則或掃描過程意外改動原始資料與型別
  try {
    JSON.parse(trimmed)
    return returnObject ? { result: trimmed, error: null, fixes: [] } : trimmed
  } catch (_) {
    // 繼續進入修復流程
  }

  const { result: repaired, fixes } = repairJsonString(trimmed, fixMissingComma, baseOffset)

  let error = null
  try {
    JSON.parse(repaired)
  } catch (e) {
    error = parseJsonError(e.message, repaired, baseOffset)
  }

  return returnObject ? { result: repaired, error, fixes } : repaired
}

function positionToLineColumn(str, pos, baseOffset = { line: 1, column: 1 }) {
  let line = 1
  let column = 1
  const limit = Math.min(pos, str.length)
  for (let idx = 0; idx < limit; idx++) {
    if (str[idx] === "\n") {
      line++
      column = 1
    } else {
      column++
    }
  }
  if (line === 1) {
    return { line: baseOffset.line, column: baseOffset.column + column - 1 }
  }
  return { line: baseOffset.line + line - 1, column }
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

function readComment(str, start) {
  if (str[start] !== "/") return null
  if (str[start + 1] === "/") {
    let i = start + 2
    while (i < str.length && str[i] !== "\n" && str[i] !== "\r") {
      i++
    }
    return { end: i, original: str.slice(start, i), closed: true }
  }
  if (str[start + 1] === "*") {
    const closeIdx = str.indexOf("*/", start + 2)
    if (closeIdx === -1) {
      return { end: str.length, original: str.slice(start), closed: false }
    }
    return { end: closeIdx + 2, original: str.slice(start, closeIdx + 2), closed: true }
  }
  return null
}

/**
 * 讀取雙引號字串，保留合法跳脫字元並將未跳脫換行轉為合法跳脫序列
 * @param {string} str
 * @param {number} start
 * @returns {{ raw: string, end: number, closed: boolean, newlineFixes: Array<{ pos: number, original: string, fixed: string }> }}
 */
function readQuotedString(str, start) {
  const parts = []
  const newlineFixes = []
  let segmentStart = start
  let i = start + 1

  while (i < str.length) {
    const char = str[i]
    if (char === "\\") {
      i += 2
      continue
    }
    if (char === "\r" || char === "\n") {
      const isCrLf = char === "\r" && str[i + 1] === "\n"
      const original = isCrLf ? "\r\n" : char
      const fixed = isCrLf ? "\\r\\n" : char === "\n" ? "\\n" : "\\r"
      parts.push(str.slice(segmentStart, i), fixed)
      newlineFixes.push({ pos: i, original, fixed })
      i += original.length
      segmentStart = i
      continue
    }
    if (char === '"') {
      const end = i + 1
      if (newlineFixes.length === 0) {
        return { raw: str.slice(start, end), end, closed: true, newlineFixes }
      }
      parts.push(str.slice(segmentStart, end))
      return { raw: parts.join(""), end, closed: true, newlineFixes }
    }
    i++
  }

  if (newlineFixes.length === 0) {
    return { raw: str.slice(start), end: str.length, closed: false, newlineFixes }
  }
  parts.push(str.slice(segmentStart))
  return { raw: parts.join(""), end: str.length, closed: false, newlineFixes }
}

/**
 * 讀取單引號字串並轉換為合法雙引號 JSON 字串
 * @param {string} str
 * @param {number} start
 * @returns {{ raw: string, original: string, end: number, closed: boolean, newlineFixes: Array<{ pos: number, original: string, fixed: string }> }}
 */
function readSingleQuotedString(str, start) {
  let content = ""
  const newlineFixes = []
  let i = start + 1

  while (i < str.length) {
    const char = str[i]
    if (char === "\\") {
      const next = str[i + 1]
      if (next === "'") {
        content += "'"
        i += 2
        continue
      }
      if (next !== undefined) {
        content += char + next
        i += 2
        continue
      }
      content += char
      i++
      continue
    }
    if (char === '"') {
      content += '\\"'
      i++
      continue
    }
    if (char === "\r" || char === "\n") {
      const isCrLf = char === "\r" && str[i + 1] === "\n"
      const original = isCrLf ? "\r\n" : char
      const fixed = isCrLf ? "\\r\\n" : char === "\n" ? "\\n" : "\\r"
      content += fixed
      newlineFixes.push({ pos: i, original, fixed })
      i += original.length
      continue
    }
    if (char === "'") {
      return { raw: '"' + content + '"', original: str.slice(start, i + 1), end: i + 1, closed: true, newlineFixes }
    }
    content += char
    i++
  }

  return { raw: '"' + content, original: str.slice(start), end: str.length, closed: false, newlineFixes }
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
  while (i < str.length) {
    const comment = readComment(str, i)
    if (!comment || !comment.closed) break
    i = readWhitespace(str, comment.end)
  }
  if (i >= str.length) return false

  if (str[i] === '"') {
    const quoted = readQuotedString(str, i)
    if (!quoted.closed) return false
    i = readWhitespace(str, quoted.end)
    return str[i] === ":"
  }

  if (str[i] === "'") {
    const quoted = readSingleQuotedString(str, i)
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
    str[i] !== '"' &&
    str[i] !== "'"
  ) {
    i++
  }
  i = readWhitespace(str, i)
  return str[i] === ":"
}

/**
 * 字串感知的 JSON 修復掃描器，並以 stack 維持括號開啟順序與記錄修復清單
 * @param {string} str
 * @param {boolean} fixMissingComma
 * @param {{ line: number, column: number }} baseOffset
 * @returns {{ result: string, fixes: Array<{ type: string, line: number, column: number, original: string, fixed: string, message: string }> }}
 */
function repairJsonString(str, fixMissingComma, baseOffset = { line: 1, column: 1 }) {
  const stack = []
  const fixes = []
  let prefix = ""
  let output = ""
  let hasClosedTopLevel = false
  let i = 0

  const topFrame = () => stack[stack.length - 1]

  const recordFix = (pos, type, original, fixed, message) => {
    const { line, column } = positionToLineColumn(str, pos, baseOffset)
    fixes.push({ type, line, column, original, fixed, message })
  }

  const recordNewlineFixes = (newlineFixes) => {
    for (const nf of newlineFixes) {
      recordFix(nf.pos, "unescaped_newline", nf.original, nf.fixed, "Escaped literal newline in string")
    }
  }

  const popTop = () => {
    const frame = stack.pop()
    output += frame.kind === "{" ? "}" : "]"
    if (stack.length > 0) {
      topFrame().state = "afterValue"
    } else {
      hasClosedTopLevel = true
    }
  }

  const insertMissingClose = (pos) => {
    const isBrace = topFrame().kind === "{"
    recordFix(
      pos,
      isBrace ? "missing_closing_brace" : "missing_closing_bracket",
      "",
      isBrace ? "}" : "]",
      isBrace ? 'Missing closing brace "}"' : 'Missing closing bracket "]"'
    )
    popTop()
  }

  const handleCloseChar = (closer, pos) => {
    const targetKind = closer === "}" ? "{" : "["
    let matchIndex = -1
    for (let j = stack.length - 1; j >= 0; j--) {
      if (stack[j].kind === targetKind) {
        matchIndex = j
        break
      }
    }

    if (matchIndex === -1) {
      const isBrace = targetKind === "{"
      if (hasClosedTopLevel) {
        recordFix(
          pos,
          isBrace ? "extra_closing_brace" : "extra_closing_bracket",
          closer,
          "",
          isBrace ? 'Removed extra closing brace "}"' : 'Removed extra closing bracket "]"'
        )
        return
      }
      recordFix(
        pos,
        isBrace ? "missing_opening_brace" : "missing_opening_bracket",
        "",
        targetKind,
        isBrace ? 'Missing opening brace "{"' : 'Missing opening bracket "["'
      )
      prefix = targetKind + prefix
      output += closer
      return
    }

    while (stack.length - 1 > matchIndex) {
      insertMissingClose(pos)
    }
    popTop()
  }

  // 若輸入直接以 key: value 開頭，先補上左大括號
  if (looksLikeObjectKeyStart(str, 0)) {
    recordFix(0, "missing_opening_brace", "", "{", 'Missing opening brace "{"')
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

    const comment = readComment(str, i)
    if (comment && comment.closed) {
      recordFix(i, "json_comment", comment.original, "", "Removed JSON comment")
      output += ws
      i = comment.end
      continue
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
        handleCloseChar(char, i)
        i++
        continue
      }
      if (char === '"') {
        const quoted = readQuotedString(str, i)
        recordNewlineFixes(quoted.newlineFixes)
        output += ws + quoted.raw
        i = quoted.end
        continue
      }
      if (char === "'") {
        const quoted = readSingleQuotedString(str, i)
        recordNewlineFixes(quoted.newlineFixes)
        recordFix(
          i,
          "single_quoted_string",
          quoted.original,
          quoted.raw,
          "Converted single-quoted string to double quotes"
        )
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
        handleCloseChar("}", i)
        i++
        continue
      }
      if (char === "]") {
        output += ws
        handleCloseChar("]", i)
        i++
        continue
      }
      if (char === ",") {
        // 略過物件開頭或連續的多餘逗號
        recordFix(i, "duplicate_comma", ",", "", "Removed extra comma")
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
        recordNewlineFixes(quoted.newlineFixes)
        output += ws + quoted.raw
        frame.state = quoted.closed ? "colon" : "afterValue"
        i = quoted.end
        continue
      }
      if (char === "'") {
        const quoted = readSingleQuotedString(str, i)
        recordNewlineFixes(quoted.newlineFixes)
        recordFix(
          i,
          "single_quoted_string",
          quoted.original,
          quoted.raw,
          "Converted single-quoted string to double quotes"
        )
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
      const quotedKey = JSON.stringify(rawKey)
      recordFix(keyStart, "unquoted_key", rawKey, quotedKey, `Key ${quotedKey} is missing quotes`)
      output += ws + quotedKey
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
        handleCloseChar(char, i)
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
          recordFix(i, "empty_value", "", '""', 'Empty value filled with ""')
          output += '""'
        }
        output += ws
        handleCloseChar(char, i)
        i++
        continue
      }
      if (char === ",") {
        if (frame.kind === "{") {
          // 空值欄位自動補成空字串
          recordFix(i, "empty_value", "", '""', 'Empty value filled with ""')
          output += '""'
          frame.state = "afterValue"
        } else {
          recordFix(i, "duplicate_comma", ",", "", "Removed extra comma")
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
        recordNewlineFixes(quoted.newlineFixes)
        output += ws + quoted.raw
        frame.state = "afterValue"
        i = quoted.end
        continue
      }
      if (char === "'") {
        const quoted = readSingleQuotedString(str, i)
        recordNewlineFixes(quoted.newlineFixes)
        recordFix(
          i,
          "single_quoted_string",
          quoted.original,
          quoted.raw,
          "Converted single-quoted string to double quotes"
        )
        output += ws + quoted.raw
        frame.state = "afterValue"
        i = quoted.end
        continue
      }

      const valueStart = i
      if (frame.kind === "{") {
        // 物件的未加引號純量值允許含冒號與空白（例如時間、IP、URL），遇結構字元、換行或前置空白的註解才結束
        while (
          i < str.length &&
          str[i] !== "," &&
          str[i] !== "}" &&
          str[i] !== "]" &&
          str[i] !== "\n" &&
          str[i] !== "\r"
        ) {
          if (i > valueStart && isWhitespace(str[i - 1])) {
            if (str[i] === '"' && looksLikeObjectKeyStart(str, i)) {
              break
            }
            if (str[i] === "'" && looksLikeObjectKeyStart(str, i)) {
              break
            }
            if (str[i] === "/" && (str[i + 1] === "/" || str[i + 1] === "*")) {
              break
            }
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
      const formatted = formatScalarToken(rawValue)
      const lower = rawValue.toLowerCase()
      if ((lower === "true" || lower === "false" || lower === "null") && rawValue !== lower) {
        recordFix(
          valueStart,
          "uppercase_keyword",
          rawValue,
          lower,
          `Keyword "${rawValue}" should be lowercase "${lower}"`
        )
      } else if (formatted !== rawValue) {
        recordFix(valueStart, "unquoted_value", rawValue, formatted, `String value ${formatted} is missing quotes`)
      }
      output += ws + formatted + trailingWs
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
        const removed = str.slice(i, lookahead).replace(/[^,]/g, "")
        recordFix(
          i,
          "trailing_comma",
          removed,
          "",
          removed.length > 1 ? "Removed trailing commas" : "Removed trailing comma"
        )
        output += ws + trailingWs
        i = lookahead
        continue
      }

      const rawCommas = str.slice(i, lastCommaEnd)
      if (rawCommas.replace(/[^,]/g, "").length > 1) {
        recordFix(i, "duplicate_comma", rawCommas, ",", "Removed duplicate comma")
      }
      output += ws + ","
      frame.state = frame.kind === "{" ? "key" : "value"
      i = lastCommaEnd
      continue
    }

    if (char === "}" || char === "]") {
      output += ws
      handleCloseChar(char, i)
      i++
      continue
    }

    // 缺少逗號時依選項決定是否自動補上
    if (fixMissingComma) {
      recordFix(i, "missing_comma", "", ",", "Inserted missing comma")
      output += "," + ws
    } else {
      output += ws
    }
    frame.state = frame.kind === "{" ? "key" : "value"
  }

  // 若輸入停在物件冒號後方，先補空字串再依開啟順序補齊括號
  if (stack.length > 0 && topFrame().kind === "{" && topFrame().state === "value") {
    recordFix(str.length, "empty_value", "", '""', 'Empty value filled with ""')
    output += '""'
  }
  while (stack.length > 0) {
    insertMissingClose(str.length)
  }

  return { result: prefix + output, fixes }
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
 * @param {{ line: number, column: number }} baseOffset
 * @returns {string}
 */
function parseJsonError(message, str, baseOffset = { line: 1, column: 1 }) {
  const pos = findErrorPosition(message, str)
  if (pos >= 0) {
    const { line, column } = positionToLineColumn(str, pos, baseOffset)
    const contextStart = Math.max(0, pos - 20)
    const contextEnd = Math.min(str.length, pos + 20)
    const context = str.substring(contextStart, contextEnd).replace(/\n/g, "\\n")
    return `JSON Syntax Error at line ${line}, column ${column}: ${message}\nContext: ...${context}...`
  }
  return `JSON Syntax Error: ${message}`
}

module.exports = { fix_json }
module.exports.default = fix_json
