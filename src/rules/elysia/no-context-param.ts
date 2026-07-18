import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  getParamTypeName,
  isContextTypeName,
  programImportsElysia,
} from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoContextParamOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

const isClassBodyMethod = (node: ESTree.Node): boolean => {
  const { parent } = node;
  return (
    parent?.type === "MethodDefinition" || parent?.type === "PropertyDefinition"
  );
};

/**
 * Disallow typing handler parameters as Elysia `Context` — destructure what
 * you need instead of passing the whole context (best-practice).
 *
 * Class methods are covered by `no-controller-context-class`.
 */
export const noContextParam = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    /** Report handler parameters typed as Elysia `Context`. */
    const reportContextParams = (params: readonly ESTree.Node[]) => {
      for (const param of params) {
        if (isContextTypeName(getParamTypeName(param))) {
          context.report({
            messageId: "contextParam",
            node: param,
          });
        }
      }
    };

    return {
      before() {
        const options = context.options as NoContextParamOptions;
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
      FunctionDeclaration(node) {
        reportContextParams(node.params);
      },
      FunctionExpression(node) {
        if (isClassBodyMethod(node)) {
          return;
        }
        reportContextParams(node.params);
      },
      ArrowFunctionExpression(node) {
        if (isClassBodyMethod(node)) {
          return;
        }
        reportContextParams(node.params);
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow typing parameters as Elysia Context; destructure needed fields",
    },
    messages: {
      contextParam:
        "Do not type parameters as `Context`. Destructure the fields you need from the handler argument instead.",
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
