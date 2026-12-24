English | [繁體中文](./README.zh-TW.md) | [简体中文](./README.zh-CN.md) | [日本語](./README.ja.md)

# 🛠️ fixJson.js
✨ Diagnose and repair malformed JSON — pinpoint the exact problem instead of guessing or silently corrupting data! 🧹

> 💡 **The Problem It Solves:** When malformed JSON arrives from APIs, webhooks, logs, or external outputs, `JSON.parse()` often stops at a cryptic error (sometimes missing line/column details in Node.js 24 V8), while blind auto-repair can hide upstream bugs by silently turning broken payloads into "valid but wrong" data. `fixJson.js` helps you **pinpoint syntax errors with exact line, column, and context**, and **safely repair common defects** when recovery is needed — without touching valid JSON or string contents.

![fixJson.js logo](./assets/logo.svg)

```javascript
// Malformed input from a log / legacy API
const bad = '{name:test,active:TRUE,currency:,items:[1,2,3'
const { result, error } = fix_json(bad)
// result => '{"name":"test","active":true,"currency":"","items":[1,2,3]}'
// error  => null (or line, column & context when unfixable)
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
// Object return format (default) - includes error details
const { result, error } = fix_json(str)
if (error) {
  console.error(error)
  // Output: JSON Syntax Error at line 1, column 10: ...
}

// Backward-compatible string return (automatically narrowed to `string` in TypeScript)
const strResult = fix_json(str, { returnObject: false })
```

# ⚙️ Options
| Option | Type | Default | Description |
|--------|------|---------|-------------|
| returnObject | boolean | true | Return `{ result, error }`; set to `false` to return a string |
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

## v1.1.1
- Switched default `README.md` to English and added `README.zh-TW.md` (Traditional Chinese), `README.zh-CN.md` (Simplified Chinese), and `README.ja.md` (Japanese) with bidirectional language switchers
- Added `AGENTS.md` documenting multi-language README sync rules and project conventions

## v1.1.0
- Refactored `fix_json` core to use a `JSON.parse` fast path, string-aware scanner, and stack-based bracket balancing; preserves escapes and string contents, fills empty values with `""`, lowercases unquoted `TRUE` / `FALSE` / `NULL`, and supports Node.js 24 V8 error location lookup (#1 / PR #6)
- Added `index.mjs` wrapper to fix ESM default exports and added TypeScript overloads in `index.d.ts` (#2 / PR #8)
- Excluded `test.js` from Jest to prevent worker crashes, fixed legacy false positives, resolved conflicting tests, and added edge-case coverage (#3 / PR #7)
- Hardened CLI (explicit `-`, reject unknown flags and missing `-o` argument, `try/catch` around writes, `--no-fix-comma`) and added `cli.test.js` (#4 / PR #9)
- Added `files` allowlist and `engines.node` (`>=20.19.0`) in `package.json`, migrated to ESLint 10 flat config, configured Prettier, and added GitHub Actions CI (#5 / PR #10)

## v1.0.3
- Added CLI tool

## v1.0.2
- Added TypeScript type definitions (`.d.ts`)
- Added ESM module support
- Synced package version

## v1.0.1
- Added trailing/duplicate comma repair
- Added unbalanced bracket repair
- Added unquoted string value repair
- Performance improvements (grouped stages + replacement table)

## v1.0.0
- Initial release
- Fix unquoted keys/values, missing commas, and empty values
- Support `null`/`true`/`false`, numbers, timestamps, IP addresses, and multiline JSON
- Error reporting with line and column hints

# 🚀 Publishing to npm
See the release and publishing guide in [docs/RELEASING.md](./docs/RELEASING.md).
