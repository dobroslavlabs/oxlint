import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { getCallName, unwrapExpression } from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";

export type RequireTaggedErrorClassOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** True when a class extends `Error` directly. */
const extendsError = (node: ESTree.Node): boolean => {
  if (node.type !== "ClassDeclaration" && node.type !== "ClassExpression") {
    return false;
  }
  const { superClass } = node;
  if (!superClass) {
    return false;
  }
  const expression = unwrapExpression(superClass);
  return expression?.type === "Identifier" && expression.name === "Error";
};

/**
 * Prefer `Schema.TaggedErrorClass` over `extends Error` / legacy
 * `Schema.TaggedError` for new domain errors.
 */
export const requireTaggedErrorClass = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as RequireTaggedErrorClassOptions;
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
      ClassDeclaration(node) {
        if (!extendsError(node)) {
          return;
        }
        const name = node.id?.name ?? "Error";
        // Skip the rare case of extending built-ins intentionally named differently —
        // still nudge domain-ish *Error classes.
        if (name === "Error" || !name.endsWith("Error")) {
          return;
        }
        context.report({
          messageId: "extendsError",
          data: { name },
          node: node.id ?? node,
        });
      },
      CallExpression(node) {
        const callName = getCallName(node);
        if (callName !== "Schema.TaggedError") {
          return;
        }
        context.report({
          messageId: "taggedError",
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer Schema.TaggedErrorClass over extends Error / Schema.TaggedError",
    },
    messages: {
      extendsError:
        "Prefer `Schema.TaggedErrorClass` for domain error `{{name}}` instead of `extends Error`.",
      taggedError:
        "`Schema.TaggedError` is outdated. Use `Schema.TaggedErrorClass` instead.",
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
