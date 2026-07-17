import { defineConfig } from "oxlint";

/**
 * Core preset — plain JS/TS rules (no React/JSX).
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  rules: {
    "dobroslavlabs/require-jsdoc": "error",
  },
});
