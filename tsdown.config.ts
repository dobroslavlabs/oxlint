import { defineConfig } from "tsdown";

export default defineConfig({
  attw: {
    level: "error",
    profile: "esm-only",
  },
  clean: true,
  dts: true,
  entry: [
    "src/index.ts",
    "src/presets/core.ts",
    "src/presets/react.ts",
    "src/presets/effect.ts",
    "src/presets/elysia.ts",
    "src/presets/bun.ts",
    "src/presets/zod.ts",
    "src/presets/tanstack-router.ts",
    "src/presets/recommended.ts",
  ],
  // TypeScript 7 dts emit logs an experimental-API warning; keep build green until TS7 stabilizes.
  failOnWarn: false,
  // Prefer .js / .d.ts with "type": "module" instead of .mjs / .d.mts
  fixedExtension: false,
  format: ["esm"],
  // Package validation (https://tsdown.dev/options/lint)
  publint: {
    level: "error",
    strict: true,
  },
  report: true,
  sourcemap: true,
  unused: {
    // Peer for consumers; plugin code imports @oxlint/plugins, not oxlint itself.
    // Presets import `oxlint` for defineConfig — keep it peer-only.
    ignore: {
      peerDependencies: ["oxlint"],
    },
    level: "error",
  },
});
