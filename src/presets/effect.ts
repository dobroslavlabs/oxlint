import { defineConfig } from "oxlint";

/**
 * Effect preset — Effect v4 AST hygiene (runners, gen discipline, tagged errors).
 *
 * Opt-in alongside `/core` and `/react` (not included in `/recommended`).
 * Pair with `@effect/language-service` for type-aware checks.
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  rules: {
    "dobroslavlabs/no-effect-run-sync-at-module-scope": "error",
    "dobroslavlabs/no-effect-wrapper-helpers": "warn",
    "dobroslavlabs/no-generic-error-in-fail": "error",
    "dobroslavlabs/no-multiple-effect-provide": "warn",
    "dobroslavlabs/no-outdated-effect-api": "error",
    "dobroslavlabs/no-run-effect-inside-effect": "error",
    "dobroslavlabs/no-run-promise-in-domain": "error",
    "dobroslavlabs/no-run-promise-in-effect-tests": "error",
    "dobroslavlabs/no-singleton-service-export": "error",
    "dobroslavlabs/no-tagged-error-instanceof": "error",
    "dobroslavlabs/no-try-catch-in-effect-gen": "error",
    "dobroslavlabs/prefer-effect-fn": "warn",
    "dobroslavlabs/prefer-return-yield-star": "warn",
    "dobroslavlabs/require-tagged-error-class": "warn",
    "dobroslavlabs/require-tagged-error-message": "warn",
  },
});
