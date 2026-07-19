import { defineRule } from "@oxlint/plugins";

import { isFunctionLike, unwrapExpression } from "../../utils/ast";
import {
  getUseCallReceiver,
  isEffectServiceUseReceiver,
  isElysiaInstanceExpression,
  programImportsElysia,
} from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoFunctionalPluginCallbackOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `new Elysia()` plugin instances over `.use((app) => app…)` callbacks.
 * Gated to files that import `elysia`. Only reports when the `.use` receiver is
 * an Elysia instance (`new Elysia…` or a same-file binding thereof) — not
 * unrelated helpers such as Effect `Service.use`.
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
        const receiver = getUseCallReceiver(node);
        if (!receiver) {
          return;
        }
        // Defense in depth: never flag Effect Service.use / Context.Service.use
        if (isEffectServiceUseReceiver(receiver)) {
          return;
        }
        if (!isElysiaInstanceExpression(receiver)) {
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
