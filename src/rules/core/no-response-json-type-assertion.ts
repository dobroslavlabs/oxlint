import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { getStaticPropertyName, unwrapExpression } from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoResponseJsonTypeAssertionOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** True for `*.json()` / `*.json?.()` call expressions (any receiver name). */
const isJsonCall = (node: ESTree.Expression | null | undefined): boolean => {
  const expression = unwrapExpression(node);
  if (!expression) {
    return false;
  }
  if (expression.type === "AwaitExpression") {
    return isJsonCall(expression.argument);
  }
  if (expression.type === "ChainExpression") {
    return isJsonCall(expression.expression as ESTree.Expression);
  }
  if (expression.type !== "CallExpression") {
    return false;
  }

  let callee = unwrapExpression(expression.callee);
  if (callee?.type === "ChainExpression") {
    callee = unwrapExpression(callee.expression as ESTree.Expression);
  }
  return (
    callee?.type === "MemberExpression" &&
    getStaticPropertyName(callee.property) === "json"
  );
};

/**
 * Disallow type-asserting `*.json()` output — parse/validate first.
 */
export const noResponseJsonTypeAssertion = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoResponseJsonTypeAssertionOptions;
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
      TSAsExpression(node) {
        if (isJsonCall(node.expression)) {
          context.report({ messageId: "asserted", node });
        }
      },
      TSTypeAssertion(node) {
        if (isJsonCall(node.expression)) {
          context.report({ messageId: "asserted", node });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow type-asserting *.json() output; parse or validate first",
    },
    messages: {
      asserted:
        "Do not type-assert *.json() output. Parse or validate external JSON before using it.",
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
