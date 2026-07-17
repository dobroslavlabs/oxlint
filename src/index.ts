import { definePlugin } from "@oxlint/plugins";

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
    // Core (JS/TS) — add rules here as they land
  },
});

export {
  HIGH_CONFIDENCE_TAGS,
  noNativeHtml,
  SUGGESTED_COMPONENTS,
  suggestComponent,
} from "./rules/react/no-native-html";
