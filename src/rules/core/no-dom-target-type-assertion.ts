import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  getMemberRootName,
  getStaticPropertyName,
  unwrapExpression,
} from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoDomTargetTypeAssertionOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** True when expression is `event.target` or `e.target`. */
const isDomTargetMember = (
  node: ESTree.Expression | null | undefined
): boolean => {
  const expression = unwrapExpression(node);
  return (
    expression?.type === "MemberExpression" &&
    getStaticPropertyName(expression.property) === "target" &&
    /^(?<name>e|event)$/u.test(getMemberRootName(expression) ?? "")
  );
};

const isDomElementType = (typeText: string): boolean =>
  /\b(?:HTMLElement|HTML[A-Za-z]+Element|Element)\b/u.test(typeText);

/**
 * Disallow casting `event.target` / `e.target` to a DOM element type.
 */
export const noDomTargetTypeAssertion = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoDomTargetTypeAssertionOptions;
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
        if (!isDomTargetMember(node.expression)) {
          return;
        }
        const typeText = context.sourceCode.getText(node.typeAnnotation);
        if (isDomElementType(typeText)) {
          context.report({ messageId: "cast", node });
        }
      },
      TSTypeAssertion(node) {
        if (!isDomTargetMember(node.expression)) {
          return;
        }
        const typeText = context.sourceCode.getText(node.typeAnnotation);
        if (isDomElementType(typeText)) {
          context.report({ messageId: "cast", node });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow casting event.target to a DOM element; use instanceof guards",
    },
    messages: {
      cast: "Do not cast event.target to a DOM element. Guard with `instanceof HTMLElement` first.",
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
