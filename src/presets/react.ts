import { defineConfig } from "oxlint";

/**
 * React preset — JSX/TSX rules for component codebases.
 *
 * Scoped to `*.{jsx,tsx}` so plain `.ts` / `.js` files stay unaffected.
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  overrides: [
    {
      files: ["**/*.{jsx,tsx}"],
      rules: {
        "dobroslavlabs/no-native-html": "error",
      },
    },
  ],
});
