import recommended from "@dobroslavlabs/oxlint/recommended";
import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import vitest from "ultracite/oxlint/vitest";

export default defineConfig({
  extends: [core, vitest, recommended],
  ignorePatterns: core.ignorePatterns ?? [],
  overrides: [
    {
      files: ["src/rules/**/*.{ts,tsx}", "tests/**/*.{ts,tsx}"],
      rules: {
        // Visitor hooks / RuleTester cases read better in logical order.
        "sort-keys": "off",
      },
    },
  ],
  rules: {
    // Package entrypoint is an intentional public barrel.
    "dobroslavlabs/no-index-barrels": ["error", { allow: ["src/index.ts"] }],
    // Ban `.js` / `.ts` / etc. in relative imports (tsconfig cannot enforce this).
    // https://oxc.rs/docs/guide/usage/linter/rules/import/extensions
    "import/extensions": ["error", "never"],
    // Auto-remove unused imports on `ultracite fix` / editor fix-all.
    // https://oxc.rs/docs/guide/usage/linter/rules/eslint/no-unused-vars
    "no-unused-vars": [
      "error",
      {
        fix: {
          imports: "safe-fix",
          variables: "off",
        },
      },
    ],
  },
});
