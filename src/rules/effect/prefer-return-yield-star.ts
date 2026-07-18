import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { getEnclosingEffectGenOrFnBody } from "../../utils/effect";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferReturnYieldStarOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

const isTerminalInEffectBody = (node: ESTree.ExpressionStatement): boolean => {
  const body = getEnclosingEffectGenOrFnBody(node);
  if (!body) {
    return false;
  }
  return body.body.at(-1) === node;
};

/**
 * Prefer `return yield*` for terminal yields inside Effect.gen / Effect.fn
 * (improves TypeScript control-flow and error-channel inference).
 */
export const preferReturnYieldStar = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as PreferReturnYieldStarOptions;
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
      ExpressionStatement(node) {
        const { expression } = node;
        if (expression.type !== "YieldExpression" || !expression.delegate) {
          return;
        }
        if (!isTerminalInEffectBody(node)) {
          return;
        }
        context.report({ messageId: "missingReturn", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer return yield* for terminal yields inside Effect.gen / Effect.fn",
    },
    messages: {
      missingReturn:
        "Use `return yield*` for terminal effects inside Effect.gen/Effect.fn.",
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
    type: "suggestion",
  },
});
