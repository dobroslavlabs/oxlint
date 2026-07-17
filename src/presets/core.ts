import { defineConfig } from "oxlint";

/**
 * Core preset — plain JS/TS rules (no React/JSX).
 *
 * Currently registers the plugin only; add `dobroslavlabs/*` core rules here as
 * they land under `src/rules/core/`.
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  rules: {
    // e.g. "dobroslavlabs/some-js-rule": "error",
  },
});
