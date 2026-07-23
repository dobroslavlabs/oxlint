import { defineConfig } from "oxlint";

/**
 * TanStack Router preset — super-strict typed navigation hygiene.
 *
 * Opt-in alongside `/core` and `/react` (not included in `/recommended`).
 * Rules only run in files that import `@tanstack/react-router`,
 * `@tanstack/solid-router`, or Start re-exports.
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  rules: {
    "dobroslavlabs/no-dynamic-router-to": "error",
    "dobroslavlabs/no-imperative-location-navigation": "error",
    "dobroslavlabs/no-relative-router-to-without-from": "error",
    "dobroslavlabs/no-router-href": "error",
    "dobroslavlabs/no-router-type-assertion": "error",
    "dobroslavlabs/require-router-hook-from": "error",
  },
});
