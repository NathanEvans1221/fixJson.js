[English](./README.md) | [繁體中文](./README.zh-TW.md) | [简体中文](./README.zh-CN.md) | 日本語

# 🛠️ fixJson.js
✨ 壊れた JSON の原因を正確に特定し、必要なときだけ安全に修復するツールです。 🧹

> 💡 **解決する課題：** API・Webhook・システムログ・外部データから壊れた JSON が届いたとき、`JSON.parse()` のエラーは分かりにくいことがあります（Node.js 24 の V8 では一部の `Unexpected token` メッセージに位置情報が欠落する場合もあります）。一方で、中身を確認せず静かに修復してしまうと、上流のバグを隠して「構文上は正しいがデータが誤っている」状態を生みます。`fixJson.js` は**行番号・列番号・周辺コンテキストで問題を素早く特定**しつつ、復旧が必要な場面では**よくある不備を安全に修復**します（有効な JSON や文字列内容は変更しません）。

![fixJson.js logo](./assets/logo.svg)

```javascript
// ログやレガシー API 由来の不正な入力
const bad = '{name:test,active:TRUE,currency:,items:[1,2,3'
const { result, error, fixes } = fix_json(bad)
// result => '{"name":"test","active":true,"currency":"","items":[1,2,3]}'
// error  => null（修復不可の場合は行番号・列番号・コンテキストを返却）
// fixes  => 修復箇所の一覧（例: missing_closing_bracket "]"、missing_closing_brace "}"）
```

### 主な利用シーン
- **上流データの問題特定**：修復できない JSON について明確な `line`・`column`・前後コンテキストを取得できます（Node.js 24 V8 エラー対応）。厳密に検出したい場合は `fixMissingComma: false` / `--no-fix-comma` で自動補完を無効にできます。
- **コントロールされた復旧**：上流を修正できない場合に、クォート欠落・空値・大文字 `TRUE`/`FALSE`/`NULL`・余分/不足カンマ・括弧不足などの一般的な不備を安全に修復します。
- **副作用ゼロの高速パス**：有効な JSON はそのまま返し、エスケープシーケンスや文字列内容を保持します。

# 📦 インストール
```bash
npm install fix-json-format
```

# ✨ 機能
- 有効な JSON の高速パス（元のデータと型を変えずにそのまま返却）
- クォートのないキー・値の修復（日本語や中国語などの非 ASCII キーに対応）
- 不足しているカンマの修復（`fixMissingComma` / `--no-fix-comma` で切り替え可能）
- 余分・連続したカンマの除去（文字列リテラルの中身は変更しない）
- 括弧の不一致・不足の修復（stack により開き順で補完し、文字列リテラルは無視）
- 空の値（例：`{"currency":,}`）を空文字列 `""` に補完
- `null` / `true` / `false` に対応（クォートなしの大文字 `NULL` / `TRUE` / `FALSE` は自動で小文字に変換）
- 数値を維持（負数・小数・指数表記に対応）
- 日時形式（ISO・スペース区切り）、IPv6 形式（`::ffff:x.x.x.x`）、URL に対応
- エスケープシーケンスと文字列内容（`\"`、`\\`、Windows パスなど）を保持
- 複数行 JSON に対応
- **詳細なエラー通知** - 修復失敗時に行番号・列番号・周辺コンテキストを表示（Node.js 24 の V8 エラーメッセージに対応）
- **TypeScript 対応** - 型定義と `returnObject` の関数オーバーロードを完備
- **ESM / CommonJS 対応** - 専用の `index.mjs` ラッパーにより名前付きエクスポートとデフォルトエクスポートの両方に対応
- **CLI ツール** - 実行時依存関係ゼロのコマンドラインツール

# 📋 動作環境
- Node.js `>=20.19.0`

# 📝 使い方

## CLI
```bash
# ファイルから読み込み
fix-json-format input.json

# 標準入力から読み込み（パイプまたは明示的な -）
cat input.json | fix-json-format
cat input.json | fix-json-format -

# ファイルへ出力
fix-json-format input.json -o output.json

# カンマ不足の自動修復を無効化
fix-json-format input.json --no-fix-comma

# 読み取り専用チェック（問題を stderr に出力し、問題があれば exit code 1 で終了）
fix-json-format input.json --check

# 修復結果を出力しつつ診断リストを stderr に表示
fix-json-format input.json --report

# 整形して出力（デフォルト 2 スペース、または 0-10 スペースを指定）
fix-json-format input.json --pretty
fix-json-format input.json --indent 4

# ヘルプを表示
fix-json-format --help
```

## CommonJS
```javascript
const { fix_json } = require("fix-json-format")
```

## ESM / TypeScript
```javascript
import { fix_json } from "fix-json-format"
// またはデフォルトエクスポート
import fixJson from "fix-json-format"
```

## API 使用例
```javascript
// オブジェクト形式で返す（デフォルト）- エラー情報と fixes 診断リストを含む
const { result, error, fixes } = fix_json(str)
if (error) {
  console.error(error)
  // 出力: JSON Syntax Error at line 1, column 10: ...
}
if (fixes.length > 0) {
  console.log(fixes)
  // [{ type: "missing_closing_bracket", line: 1, column: 16, original: "", fixed: "]", message: 'Missing closing bracket "]"' }]
}

// 後方互換 - 文字列を返す（TypeScript では自動で `string` に推論されます）
const strResult = fix_json(str, { returnObject: false })
```

# ⚙️ オプション
| オプション | 型 | デフォルト | 説明 |
|------------|----|------------|------|
| returnObject | boolean | true | `{ result, error, fixes }` を返します。`false` の場合は文字列を返します |
| fixMissingComma | boolean | true | 不足しているカンマを自動で補います |

# 🧪 テストとチェック
```bash
npm test             # Jest ユニットテストと CLI テスト
npm run test:legacy  # 旧テストスクリプト (test.js)
npm run lint         # ESLint チェック
npm run format:check # Prettier フォーマットチェック
```

## ローカル CLI テスト
```bash
# 開発用にローカルリンク
npm link
fix-json-format --version
fix-json-format --help
echo '{name:"test"}' | fix-json-format

# または npx で直接実行
npx fix-json-format --version
echo '{name:"test"}' | npx fix-json-format
```

# 📋 変更履歴
[CHANGELOG.md](./CHANGELOG.md) を参照してください。

# 🚀 npm への公開
公開・リリース手順は [docs/RELEASING.md](./docs/RELEASING.md) を参照してください。
