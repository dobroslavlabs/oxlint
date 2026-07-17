import { definePlugin } from "@oxlint/plugins";

import { requireJsDoc } from "./rules/core/require-jsdoc";
import { noNativeHtml } from "./rules/react/no-native-html";

/**
 * Custom Oxlint JS plugin (`dobroslavlabs/*` rules).
 *
 * Prefer presets (`@dobroslavlabs/oxlint/react`, `/core`, `/recommended`) so
 * rules are enabled with the right file scopes. Import this entry only when
 * you want to register the plugin yourself and pick rules manually.
 */
export default definePlugin({
  meta: {
    name: "dobroslavlabs",
  },
  rules: {
    // React / JSX
    "no-native-html": noNativeHtml,
    // Core (JS/TS)
    "require-jsdoc": requireJsDoc,
  },
});

export {
  DEFAULT_MIN_COMPLEXITY,
  DEFAULT_MIN_PARAMS,
  DEFAULT_MIN_STATEMENTS,
  requireJsDoc,
} from "./rules/core/require-jsdoc";

export {
  HIGH_CONFIDENCE_TAGS,
  noNativeHtml,
  SUGGESTED_COMPONENTS,
  suggestComponent,
} from "./rules/react/no-native-html";
