import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  getEnclosingFunctionName,
  getStaticPropertyName,
  isFunctionLike,
} from "../../utils/ast";
import { functionReturnsJsx } from "../../utils/jsx";
import { isComponentName, isTestFile, matchesAllow } from "../../utils/path";

export type NoRenderHelperFunctionsInComponentsOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow JSX-returning helper functions nested inside React components,
 * and lowercase (non-component) functions that return JSX at module scope.
 *
 * Module-level PascalCase components are allowed. Nested PascalCase helpers
 * inside a component are still reported (`insideComponent`).
 */
export const noRenderHelperFunctionsInComponents = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    /** Report JSX-returning helpers nested in components or at module scope. */
    const check = (
      reportNode: ESTree.Node,
      functionNode: ESTree.Function | ESTree.ArrowFunctionExpression
    ) => {
      if (!functionReturnsJsx(functionNode, context.sourceCode.visitorKeys)) {
        return;
      }

      const enclosing = getEnclosingFunctionName(functionNode);
      const functionName =
        getStaticPropertyName(reportNode) ??
        (reportNode.type === "Identifier" ? reportNode.name : null);

      if (!isComponentName(enclosing) && isComponentName(functionName)) {
        return;
      }

      context.report({
        messageId: isComponentName(enclosing)
          ? "insideComponent"
          : "nonComponent",
        node: reportNode,
      });
    };

    return {
      before() {
        const options =
          context.options as NoRenderHelperFunctionsInComponentsOptions;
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
      FunctionDeclaration(node) {
        check(node.id ?? node, node);
      },
      VariableDeclarator(node) {
        if (!isFunctionLike(node.init)) {
          return;
        }
        check(node.id.type === "Identifier" ? node.id : node, node.init);
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow JSX-returning helper functions inside React components",
    },
    messages: {
      insideComponent:
        "Do not define JSX-returning functions inside React components. Split conditional UI into named subcomponent files.",
      nonComponent:
        "Only React components may return JSX. Rename this JSX-returning function as a component or extract a component file.",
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
