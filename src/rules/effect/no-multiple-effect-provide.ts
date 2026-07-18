import { defineRule } from "@oxlint/plugins";

import {
  collectChainedPipeArguments,
  countEffectProvideCalls,
  isOutermostPipeCall,
} from "../../utils/effect";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoMultipleEffectProvideOptions = [
  {
    /**
     * Maximum allowed `Effect.provide` calls in one pipe/call chain.
     * Default: `1`.
     */
    max?: number;
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow long chains of `Effect.provide` in one pipe — prefer composed Layers.
 * Counts across `a.pipe(…).pipe(…)` as a single chain (outermost call only).
 */
export const noMultipleEffectProvide = defineRule({
  createOnce(context) {
    let max = 1;
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoMultipleEffectProvideOptions;
        max = options[0]?.max ?? 1;
        allow = options[0]?.allow ?? [];
        if (
          max < 1 ||
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      CallExpression(node) {
        if (!isOutermostPipeCall(node)) {
          return;
        }
        const args = collectChainedPipeArguments(node);
        if (!args) {
          return;
        }
        const count = countEffectProvideCalls(args);
        if (count <= max) {
          return;
        }
        context.report({
          messageId: "multipleProvide",
          data: { count: String(count), max: String(max) },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow multiple Effect.provide calls in one pipe; compose Layers instead",
    },
    messages: {
      multipleProvide:
        "Found {{count}} `Effect.provide` calls in one pipe (max {{max}}). Compose Layers and provide once.",
    },
    schema: [
      {
        type: "object",
        properties: {
          max: { type: "integer", minimum: 1 },
          allow: {
            type: "array",
            items: { type: "string", minLength: 1 },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    type: "suggestion",
  },
});
