import { defineConfig } from "oxlint";

/**
 * Core preset — plain JS/TS rules (no React/JSX).
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  rules: {
    "dobroslavlabs/no-direct-process-env": "error",
    "dobroslavlabs/no-dom-target-type-assertion": "error",
    "dobroslavlabs/no-double-type-assertion": "error",
    // Configure with `paths` / `patterns` — no-op until options are set.
    "dobroslavlabs/no-forbidden-imports": "error",
    "dobroslavlabs/no-index-barrels": "error",
    "dobroslavlabs/no-index-imports": "error",
    "dobroslavlabs/no-pure-re-export-files": "error",
    "dobroslavlabs/no-response-json-type-assertion": "error",
    "dobroslavlabs/require-jsdoc": "error",
  },
});
