import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { getEnclosingFunctionName, isFunctionLike } from "../../utils/ast";
import { functionReturnsJsx } from "../../utils/jsx";
import { isComponentName, isTestFile, matchesAllow } from "../../utils/path";

export type NoJsxIifeInComponentsOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow hiding JSX in immediately-invoked functions inside components.
 */
export const noJsxIifeInComponents = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoJsxIifeInComponentsOptions;
        allow = options[0]?.allow ?? [];
        const { filename } = context;

        if (!filename.endsWith(".tsx") && !filename.endsWith(".jsx")) {
          return false;
        }
        if (isTestFile(filename) || matchesAllow(filename, allow)) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      VariableDeclarator(node) {
        if (
          node.init?.type !== "CallExpression" ||
          !isFunctionLike(node.init.callee)
        ) {
          return;
        }

        const callee = node.init.callee as
          | ESTree.Function
          | ESTree.ArrowFunctionExpression;

        if (!functionReturnsJsx(callee, context.sourceCode.visitorKeys)) {
          return;
        }

        const enclosing = getEnclosingFunctionName(node);
        if (!isComponentName(enclosing)) {
          return;
        }

        context.report({ messageId: "iife", node });
      },
    };
  },
  meta: {
    docs: {
      description: "Disallow JSX-returning IIFEs inside React components",
    },
    messages: {
      iife: "Do not hide JSX in immediately invoked functions inside React components. Render the conditional UI inline or extract a component.",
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
