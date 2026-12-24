English | [繁體中文](./README.zh-TW.md) | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md)

# 🛠️ fixJson.js
✨ Diagnose and repair malformed JSON — pinpoint the exact problem instead of guessing or silently corrupting data! 🧹

> 💡 **The Problem It Solves:** When malformed JSON arrives from APIs, webhooks, logs, or external outputs, `JSON.parse()` often stops at a cryptic error (sometimes missing line/column details in Node.js 24 V8), while blind auto-repair can hide upstream bugs by silently turning broken payloads into "valid but wrong" data. `fixJson.js` helps you **pinpoint syntax errors with exact line, column, and context**, and **safely repair common defects** when recovery is needed — without touching valid JSON or string contents.

![fixJson.js logo](./assets/logo.svg)

```javascript
// Malformed input from a log / legacy API
const bad = '{name:test,active:TRUE,currency:,items:[1,2,3'
const { result, error, fixes } = fix_json(bad)
// result => '{"name":"test","active":true,"currency":"","items":[1,2,3]}'
// error  => null (or line, column & context when unfixable)
// fixes  => exact list of changes, e.g. missing_closing_bracket "]", missing_closing_brace "}"
```

### When to use it
- **Diagnose upstream issues**: Get clear `line`, `column`, and surrounding context when JSON fails to parse (works on Node.js 24 V8 `Unexpected token` messages), and toggle `fixMissingComma: false` / `--no-fix-comma` when you want stricter detection.
- **Controlled recovery**: Safely recover common real-world defects (unquoted keys/values, empty values, uppercase `TRUE`/`FALSE`/`NULL`, trailing/missing commas, unbalanced brackets) when you cannot change the upstream source.
- **Zero-risk fast path**: Valid JSON returns unchanged via `JSON.parse()`, leaving escapes and string contents intact.

# 📦 Installation
```bash
npm install fix-json-format
```

# ✨ Features
- Valid JSON fast path (returns valid JSON unchanged to preserve original data and types)
- Fix unquoted keys and values (including unquoted Unicode/CJK keys)
- Fix missing commas (toggleable via `fixMissingComma` / `--no-fix-comma`)
- Remove trailing and consecutive duplicate commas (structure-aware; never alters string contents)
- Balance missing brackets/braces (stack-based closing order; ignores string literals)
- Convert empty object values (e.g. `{"currency":,}`) to empty strings `""`
- Support `null` / `true` / `false` (unquoted uppercase `NULL` / `TRUE` / `FALSE` are lowercased automatically)
- Preserve numeric values (including negatives, floats, and scientific notation)
- Support timestamps (ISO and space-separated), IPv6 addresses (`::ffff:x.x.x.x`), and URLs
- Preserve escape sequences and string contents (`\"`, `\\`, Windows paths)
- Support multiline JSON
- **Detailed Error Reporting** - Reports line, column, and context when repair fails (compatible with Node.js 24 V8 error messages)
- **TypeScript Support** - Full type definitions with function overloads for `returnObject`
- **ESM & CommonJS Support** - Named and default exports via a dedicated `index.mjs` wrapper
- **CLI Tool** - Command-line interface with zero runtime dependencies

# 📋 Requirements
- Node.js `>=20.19.0`

# 📝 Usage

## CLI
```bash
# Read from a file
fix-json-format input.json

# Read from stdin (piped or explicit -)
cat input.json | fix-json-format
cat input.json | fix-json-format -

# Write output to a file
fix-json-format input.json -o output.json

# Disable missing-comma auto-repair
fix-json-format input.json --no-fix-comma

# Read-only check (prints every issue to stderr, exits 1 if any issue is found)
fix-json-format input.json --check

# Repair and print the diagnostic fix list to stderr
fix-json-format input.json --report

# Pretty-print output (2 spaces, or custom 0-10 spaces)
fix-json-format input.json --pretty
fix-json-format input.json --indent 4

# Show help
fix-json-format --help
```

## CommonJS
```javascript
const { fix_json } = require("fix-json-format")
```

## ESM / TypeScript
```javascript
import { fix_json } from "fix-json-format"
// Or default export
import fixJson from "fix-json-format"
```

## API Examples
```javascript
// Object return format (default) - includes error details and fixes list
const { result, error, fixes } = fix_json(str)
if (error) {
  console.error(error)
  // Output: JSON Syntax Error at line 1, column 10: ...
}
if (fixes.length > 0) {
  console.log(fixes)
  // [{ type: "missing_closing_bracket", line: 1, column: 16, original: "", fixed: "]", message: 'Missing closing bracket "]"' }]
}

// Backward-compatible string return (automatically narrowed to `string` in TypeScript)
const strResult = fix_json(str, { returnObject: false })
```

# ⚙️ Options
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| returnObject | boolean | true | Return `{ result, error, fixes }`; set to `false` to return a string |
| fixMissingComma | boolean | true | Automatically insert missing commas |

# 🧪 Testing & Checks
```bash
npm test             # Jest unit and CLI tests
npm run test:legacy  # Legacy test script (test.js)
npm run lint         # ESLint check
npm run format:check # Prettier format check
```

## Local CLI Testing
```bash
# Link locally for development
npm link
fix-json-format --version
fix-json-format --help
echo '{name:"test"}' | fix-json-format

# Or run directly with npx
npx fix-json-format --version
echo '{name:"test"}' | npx fix-json-format
```

# 📋 Changelog
See [CHANGELOG.md](./CHANGELOG.md).

# 🚀 Publishing to npm
See the release and publishing guide in [docs/RELEASING.md](./docs/RELEASING.md).
