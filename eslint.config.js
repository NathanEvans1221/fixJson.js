const nodeGlobals = {
  __dirname: "readonly",
  __filename: "readonly",
  console: "readonly",
  module: "readonly",
  process: "readonly",
  require: "readonly",
}

const jestGlobals = {
  afterAll: "readonly",
  beforeAll: "readonly",
  describe: "readonly",
  expect: "readonly",
  test: "readonly",
}

const baseRules = {
  "eqeqeq": ["error", "always"],
  "no-constant-condition": "error",
  "no-redeclare": "error",
  "no-undef": "error",
  "no-unreachable": "error",
  "no-unused-vars": ["error", { argsIgnorePattern: "^_", caughtErrorsIgnorePattern: "^_" }],
  "no-var": "error",
}

module.exports = [
  {
    ignores: ["node_modules/**", ".codegraph/**", ".projectmem/**"],
  },
  {
    files: ["index.js", "bin/cli.js", "test.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: nodeGlobals,
    },
    rules: baseRules,
  },
  {
    files: ["index.mjs"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: nodeGlobals,
    },
    rules: baseRules,
  },
  {
    files: ["*.test.js"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "commonjs",
      globals: {
        ...nodeGlobals,
        ...jestGlobals,
      },
    },
    rules: baseRules,
  },
]
