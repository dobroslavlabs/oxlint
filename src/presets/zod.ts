import { defineConfig } from "oxlint";

/**
 * Zod preset — Zod schema naming and modern format helpers.
 *
 * Opt-in alongside `/core` and `/react` (not included in `/recommended`).
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  rules: {
    "dobroslavlabs/zod-modern-format-validators": "error",
    "dobroslavlabs/zod-schema-naming": "error",
  },
});
