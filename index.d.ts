export type FixEntryType =
  | "missing_opening_brace"
  | "missing_opening_bracket"
  | "missing_closing_brace"
  | "missing_closing_bracket"
  | "extra_closing_brace"
  | "extra_closing_bracket"
  | "missing_comma"
  | "trailing_comma"
  | "duplicate_comma"
  | "unquoted_key"
  | "unquoted_value"
  | "empty_value"
  | "uppercase_keyword"
  | "single_quoted_string"
  | "json_comment"
  | "unescaped_newline"

export interface FixEntry {
  /** 修復類型代碼 */
  type: FixEntryType
  /** 1-indexed 行號 */
  line: number
  /** 1-indexed 欄號 */
  column: number
  /** 原始片段 */
  original: string
  /** 修補後片段 */
  fixed: string
  /** 簡明英文說明 */
  message: string
}

export interface FixJsonOptions {
  /**
   * 回傳物件格式 { result, error, fixes }，設為 false 回傳字串
   * @default true
   */
  returnObject?: boolean
  /**
   * 自動修復漏逗號
   * @default true
   */
  fixMissingComma?: boolean
}

export interface FixJsonResult {
  /** 修復後的 JSON 字串 */
  result: string
  /** 錯誤訊息，修復失敗時會包含行號與位置 */
  error: string | null
  /** 已執行的修復診斷清單（合法 JSON 時為空陣列） */
  fixes: FixEntry[]
}

/**
 * 格式化 json 字串，修正不正常的 json 資料格式
 *
 * @param str - 待修復的 JSON 字串
 * @param options - 選項
 * @returns 修復後的結果
 *
 * @example
 * // 回傳物件格式
 * const { result, error, fixes } = fix_json('{name:"test"}')
 *
 * @example
 * // 向後相容 - 回傳字串
 * const result = fix_json('{name:"test"}', { returnObject: false })
 */
export function fix_json(str: string, options: FixJsonOptions & { returnObject: false }): string
export function fix_json(str: string, options?: FixJsonOptions & { returnObject?: true }): FixJsonResult
export function fix_json(str: string, options?: FixJsonOptions): FixJsonResult | string

export default fix_json
