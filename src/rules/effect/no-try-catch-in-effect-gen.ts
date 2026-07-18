import { defineRule } from "@oxlint/plugins";

import { isInsideEffectGenOrFn } from "../../utils/effect";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoTryCatchInEffectGenOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow `try`/`catch` inside `Effect.gen` / `Effect.fn` — use Effect.try,
 * tryPromise, catchTag, or catchCause.
 */
export const noTryCatchInEffectGen = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoTryCatchInEffectGenOptions;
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
      TryStatement(node) {
        if (!isInsideEffectGenOrFn(node)) {
          return;
        }
        context.report({ messageId: "tryCatch", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow try/catch inside Effect.gen or Effect.fn; use Effect.try / catchTag",
    },
    messages: {
      tryCatch:
        "Do not use try/catch inside Effect.gen/Effect.fn. Use Effect.try, Effect.tryPromise, catchTag, or catchCause.",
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
