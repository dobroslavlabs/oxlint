import { defineRule } from "@oxlint/plugins";

import { getCallName } from "../../utils/ast";
import { isEffectRunnerCall, isInsideEffectGenOrFn } from "../../utils/effect";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoRunEffectInsideEffectOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow nesting `runPromise` / `runSync` / `runFork` inside `Effect.gen` /
 * `Effect.fn` — use `Effect.tryPromise`, `callback`, or a single boundary run.
 */
export const noRunEffectInsideEffect = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoRunEffectInsideEffectOptions;
        allow = options[0]?.allow ?? [];
        if (
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      CallExpression(node) {
        const callName = getCallName(node);
        if (!isEffectRunnerCall(callName)) {
          return;
        }
        if (!isInsideEffectGenOrFn(node)) {
          return;
        }
        context.report({
          messageId: "nestedRunner",
          data: { name: callName ?? "run*" },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow Effect.runPromise/runSync/runFork inside Effect.gen or Effect.fn",
    },
    messages: {
      nestedRunner:
        "Do not call `{{name}}` inside Effect.gen/Effect.fn. Use Effect.tryPromise, Effect.callback, or run once at the boundary.",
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
