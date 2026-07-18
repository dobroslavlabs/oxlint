import { defineConfig } from "oxlint";

import core from "./core";
import react from "./react";

/**
 * Recommended preset — core (JS/TS) + react (JSX/TSX).
 *
 * Start here for most projects; pick `/core` or `/react` alone when you only
 * want one surface. Opt into `/effect`, `/elysia`, `/bun`, and `/zod` separately.
 */
export default defineConfig({
  extends: [core, react],
});
