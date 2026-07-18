import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { isTestFile, matchesAllow } from "../../utils/path";

export type NoDoubleTypeAssertionOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

const isTypeAssertion = (
  node: ESTree.Expression | null | undefined
): node is ESTree.TSAsExpression | ESTree.TSTypeAssertion =>
  node?.type === "TSAsExpression" || node?.type === "TSTypeAssertion";

const isUnknownAnnotation = (
  context: { sourceCode: { getText: (node: ESTree.Node) => string } },
  node: ESTree.TSAsExpression | ESTree.TSTypeAssertion
): boolean => context.sourceCode.getText(node.typeAnnotation) === "unknown";

/**
 * Disallow nested / double type assertions (`as unknown as T`, `(x as A) as B`).
 */
export const noDoubleTypeAssertion = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoDoubleTypeAssertionOptions;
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
        // Nested under another assertion: report once on the outer node only.
        if (
          node.parent.type === "TSAsExpression" ||
          node.parent.type === "TSTypeAssertion"
        ) {
          return;
        }

        if (!isTypeAssertion(node.expression)) {
          return;
        }

        const inner = node.expression;
        if (isUnknownAnnotation(context, inner)) {
          context.report({ messageId: "unknownBridge", node });
          return;
        }

        context.report({ messageId: "double", node });
      },
      TSTypeAssertion(node) {
        if (
          node.parent.type === "TSAsExpression" ||
          node.parent.type === "TSTypeAssertion"
        ) {
          return;
        }

        if (!isTypeAssertion(node.expression)) {
          return;
        }

        const inner = node.expression;
        if (isUnknownAnnotation(context, inner)) {
          context.report({ messageId: "unknownBridge", node });
          return;
        }

        context.report({ messageId: "double", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow double type assertions; prefer parsers or guards at boundaries",
    },
    messages: {
      double:
        "Do not use double type assertions. Add a parser, guard, or typed adapter at the boundary.",
      unknownBridge:
        "Do not use `as unknown as ...`. Add a parser, guard, or typed adapter at the boundary.",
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
