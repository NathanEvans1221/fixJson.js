# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.2.0] - 2026-12-25

### Added
- Add CLI `--pretty` (2-space indent) and `--indent <0-10>` formatting options with input validation and tests (#15)
- Add `typescript` devDependency, `types.test-d.ts` (including overload and `@ts-expect-error` assertions), `npm run typecheck`, and CI typecheck step (#13)
- Support converting single-quoted strings (`single_quoted_string`), stripping JSONC `//` and `/* */` comments (`json_comment`), escaping literal newlines in strings (`unescaped_newline`), and removing extra closing braces/brackets after a closed top-level container (`extra_closing_brace` / `extra_closing_bracket`) (#12)
- Return a `fixes` diagnostic array by default from `fix_json()` (`{ result, error, fixes }`) with `type`, 1-indexed `line`/`column`, `original`, `fixed`, and `message` for each repair; valid JSON returns `fixes: []` (#17)
- Preserve original 1-indexed `line`/`column` offsets when input has leading whitespace or newlines
- Export `FixEntryType` and `FixEntry` types and add `fixes: FixEntry[]` to `FixJsonResult` in `index.d.ts` (#17)
- Add CLI `--check` (read-only check; exits `1` if issues or errors are found, ignores `-o`) and `--report` (prints fix diagnostics to `stderr`) flags (#17)
- Add zero-dependency, diagnostic-schema, and CLI read-only guardian tests

### Changed
- Updated `package.json` `description` and `keywords` for JSON diagnostics/repair discoverability, published GitHub Release `v1.1.1`, and recorded `devDependencies` audit result (`0` critical/high/low, `18` moderate exclusively in Jest transitive `glob`/`minimatch`; runtime `0` vulnerabilities) (#14)
- Extracted release history from all four READMEs into this single `CHANGELOG.md`

## [1.1.1] - 2026-12-24

### Changed
- Switched default `README.md` to English and added `README.zh-TW.md` (Traditional Chinese), `README.zh-CN.md` (Simplified Chinese), and `README.ja.md` (Japanese) with four-way language switchers
- Added `AGENTS.md` documenting multi-language README sync rules and project conventions

## [1.1.0] - 2026-12-24

### Changed
- Refactored `fix_json` core to use a `JSON.parse` fast path, string-aware scanner, and stack-based bracket balancing; preserves escapes and string contents, fills empty values with `""`, lowercases unquoted `TRUE` / `FALSE` / `NULL`, and supports Node.js 24 V8 error location lookup (#1 / PR #6)
- Added `index.mjs` wrapper to fix ESM default exports and added TypeScript overloads in `index.d.ts` (#2 / PR #8)
- Excluded `test.js` from Jest to prevent worker crashes, fixed legacy false positives, resolved conflicting tests, and added edge-case coverage (#3 / PR #7)
- Hardened CLI (explicit `-`, reject unknown flags and missing `-o` argument, `try/catch` around writes, `--no-fix-comma`) and added `cli.test.js` (#4 / PR #9)
- Added `files` allowlist and `engines.node` (`>=20.19.0`) in `package.json`, migrated to ESLint 10 flat config, configured Prettier, and added GitHub Actions CI (#5 / PR #10)
- Added `assets/logo.svg` banner (included in `package.json` `files`) and replaced the broken external README logo link

## [1.0.3] - 2026-02-28

### Added
- Added CLI tool (`bin/cli.js`)

## [1.0.2] - 2026-02-28

### Added
- Added TypeScript type definitions (`.d.ts`) and ESM module support

## [1.0.1] - 2026-02-28

### Added
- Added trailing/duplicate comma repair, unbalanced bracket repair, and unquoted string value repair
- Grouped replacement stages for better performance

## [1.0.0]

### Added
- Initial release: fix unquoted keys/values, missing commas, and empty values; support `null`/`true`/`false`, numbers, timestamps, IP addresses, multiline JSON, and error location hints
