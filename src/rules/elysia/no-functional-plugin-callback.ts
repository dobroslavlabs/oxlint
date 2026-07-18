import { defineRule } from "@oxlint/plugins";

import { getCallName, isFunctionLike, unwrapExpression } from "../../utils/ast";
import { programImportsElysia } from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoFunctionalPluginCallbackOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `new Elysia()` plugin instances over `.use((app) => app…)` callbacks.
 * Gated to files that import `elysia`.
 */
export const noFunctionalPluginCallback = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoFunctionalPluginCallbackOptions;
        allow = options[0]?.allow ?? [];
        if (
          !programImportsElysia(context.sourceCode.ast) ||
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
        const leaf = callName?.split(".").at(-1);
        if (leaf !== "use") {
          return;
        }
        const [first] = node.arguments;
        if (!first || first.type === "SpreadElement") {
          return;
        }
        const expression = unwrapExpression(first as never);
        if (!isFunctionLike(expression)) {
          return;
        }
        context.report({
          messageId: "functionalPlugin",
          node: expression,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow functional .use((app) => …) plugins; prefer new Elysia() instances",
    },
    messages: {
      functionalPlugin:
        'Prefer `new Elysia({ name: "…" })` plugin instances over `.use((app) => …)` callbacks.',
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
