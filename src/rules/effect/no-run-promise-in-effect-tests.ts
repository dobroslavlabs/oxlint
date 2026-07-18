import { defineRule } from "@oxlint/plugins";

import { getCallName } from "../../utils/ast";
import { isEffectRunPromiseCall } from "../../utils/effect";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoRunPromiseInEffectTestsOptions = [
  {
    /** Path substrings that skip the rule (fixture harnesses, etc.). */
    allow?: string[];
  }?,
];

/**
 * Disallow `runPromise` in test files — prefer `@effect/vitest` `it.effect`.
 */
export const noRunPromiseInEffectTests = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoRunPromiseInEffectTestsOptions;
        allow = options[0]?.allow ?? [];

        if (
          !isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      CallExpression(node) {
        const callName = getCallName(node);
        if (!isEffectRunPromiseCall(callName)) {
          return;
        }
        context.report({
          messageId: "runPromiseInTest",
          data: { name: callName ?? "runPromise" },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow Effect.runPromise in tests; use @effect/vitest it.effect instead",
    },
    messages: {
      runPromiseInTest:
        "Do not call `{{name}}` in tests. Use `it.effect` from `@effect/vitest` (and assert from `@effect/vitest/utils`).",
    },
    schema: [
      {
        type: "object",
        properties: {
          allow: {
            type: "array",
            items: { type: "string", minLength: 1 },
            uniqueItems: true,
          },
        },
        additionalProperties: false,
      },
    ],
    type: "problem",
  },
});
