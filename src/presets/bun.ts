import { defineConfig } from "oxlint";

/**
 * Bun preset — prefer Bun-native APIs over Node fallbacks.
 *
 * Opt-in for Bun apps (not included in `/recommended`). Start as `warn` so
 * isomorphic packages can adopt gradually via `{ allow }` path options.
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  rules: {
    "dobroslavlabs/no-bun-sleep-sync-in-async": "error",
    "dobroslavlabs/no-node-http-server": "warn",
    "dobroslavlabs/prefer-bun-file-read": "warn",
    "dobroslavlabs/prefer-bun-shell": "warn",
    "dobroslavlabs/prefer-bun-spawn": "warn",
    "dobroslavlabs/prefer-bun-sqlite": "warn",
    "dobroslavlabs/prefer-bun-sqlite-strict": "warn",
    "dobroslavlabs/prefer-bun-write": "warn",
    "dobroslavlabs/prefer-import-meta-paths": "warn",
    "dobroslavlabs/prefer-response-json": "warn",
  },
});
