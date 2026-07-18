import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  getParamTypeName,
  isContextTypeName,
  programImportsElysia,
} from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoControllerContextClassOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow class methods typed with Elysia `Context` — keep controllers
 * decoupled from HTTP context (best-practice).
 */
export const noControllerContextClass = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    /** Report class methods whose parameters are typed as Elysia `Context`. */
    const reportIfContextParams = (
      params: readonly ESTree.Node[],
      reportNode: ESTree.Node
    ) => {
      for (const param of params) {
        if (isContextTypeName(getParamTypeName(param))) {
          context.report({
            messageId: "contextClass",
            node: reportNode,
          });
          return;
        }
      }
    };

    return {
      before() {
        const options = context.options as NoControllerContextClassOptions;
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
      MethodDefinition(node) {
        if (node.value.type !== "FunctionExpression") {
          return;
        }
        reportIfContextParams(node.value.params, node.key);
      },
      PropertyDefinition(node) {
        if (
          node.value?.type !== "ArrowFunctionExpression" &&
          node.value?.type !== "FunctionExpression"
        ) {
          return;
        }
        reportIfContextParams(node.value.params, node.key);
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow class methods that take Elysia Context; keep controllers decoupled",
    },
    messages: {
      contextClass:
        "Do not type class methods with `Context`. Keep controllers decoupled and destructure handler fields at the Elysia route instead.",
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
