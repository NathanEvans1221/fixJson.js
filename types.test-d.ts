import defaultFix, {
  fix_json,
  type FixEntry,
  type FixEntryType,
  type FixJsonOptions,
  type FixJsonResult,
} from "./index"

const defaultResult: FixJsonResult = fix_json("{name:test}")
const explicitObjectResult: FixJsonResult = fix_json("{name:test}", { returnObject: true })
const defaultImportResult: FixJsonResult = defaultFix("{name:test}")
const fixes: FixEntry[] = defaultResult.fixes
const firstType: FixEntryType = fixes[0].type

const stringResult: string = fix_json("{name:test}", { returnObject: false })
const defaultImportString: string = defaultFix("{name:test}", { returnObject: false })

const dynamicOptions: FixJsonOptions = {}
const unionResult: FixJsonResult | string = fix_json("{name:test}", dynamicOptions)

// @ts-expect-error returnObject: false narrows to string, not FixJsonResult
const invalidObject: FixJsonResult = fix_json("{name:test}", { returnObject: false })

// @ts-expect-error default returnObject narrows to FixJsonResult, not string
const invalidString: string = fix_json("{name:test}")

// @ts-expect-error invalid FixEntryType must be rejected
const invalidFixType: FixEntryType = "non_existent_fix_type"

void [
  defaultResult,
  explicitObjectResult,
  defaultImportResult,
  fixes,
  firstType,
  stringResult,
  defaultImportString,
  unionResult,
  invalidObject,
  invalidString,
  invalidFixType,
]
