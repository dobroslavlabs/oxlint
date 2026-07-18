import { defineConfig } from "oxlint";

/**
 * Elysia preset — ElysiaJS best-practice AST hygiene.
 *
 * Opt-in alongside `/core` and `/react` (not included in `/recommended`).
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  rules: {
    "dobroslavlabs/no-context-param": "error",
    "dobroslavlabs/no-controller-context-class": "error",
    "dobroslavlabs/no-cookie-undefined-check": "error",
    "dobroslavlabs/no-functional-plugin-callback": "warn",
    "dobroslavlabs/prefer-status-helper": "warn",
    "dobroslavlabs/prefer-throw-status": "warn",
    "dobroslavlabs/require-plugin-name": "warn",
    "dobroslavlabs/require-response-schema": "warn",
    "dobroslavlabs/require-route-schema": "error",
  },
});
