import { defineConfig } from "oxlint";

/**
 * React preset — JSX/TSX and React convention rules.
 *
 * Component / JSX hygiene rules are scoped to `*.{jsx,tsx}`.
 * Hook file-shape rules also apply to `use-*.ts` modules.
 */
export default defineConfig({
  jsPlugins: ["@dobroslavlabs/oxlint"],
  overrides: [
    {
      files: ["**/*.{jsx,tsx}"],
      rules: {
        "dobroslavlabs/component-file-name-match": "error",
        "dobroslavlabs/no-jsx-iife-in-components": "error",
        "dobroslavlabs/no-jsx-local-constants-in-components": "error",
        "dobroslavlabs/no-jsx-module-constants": "error",
        "dobroslavlabs/no-jsx-variable-reassignment-in-components": "error",
        "dobroslavlabs/no-multi-component-files": "error",
        "dobroslavlabs/no-native-html": "error",
        "dobroslavlabs/no-render-helper-functions-in-components": "error",
      },
    },
  ],
  rules: {
    "dobroslavlabs/hook-file-name-match": "error",
    "dobroslavlabs/no-multi-hook-files": "error",
    "dobroslavlabs/no-react-namespace": "error",
  },
});
