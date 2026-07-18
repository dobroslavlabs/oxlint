import { defineRule } from "@oxlint/plugins";

import { getEnclosingFunctionName } from "../../utils/ast";
import { expressionContainsJsx } from "../../utils/jsx";
import { isComponentName, isTestFile, matchesAllow } from "../../utils/path";

export type NoJsxVariableReassignmentInComponentsOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow building JSX by reassigning locals inside React components.
 */
export const noJsxVariableReassignmentInComponents = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options =
          context.options as NoJsxVariableReassignmentInComponentsOptions;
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
      AssignmentExpression(node) {
        if (node.left.type !== "Identifier") {
          return;
        }
        if (
          !expressionContainsJsx(node.right, context.sourceCode.visitorKeys)
        ) {
          return;
        }

        const enclosing = getEnclosingFunctionName(node);
        if (!isComponentName(enclosing)) {
          return;
        }

        context.report({ messageId: "reassign", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow building JSX by reassigning local variables in React components",
    },
    messages: {
      reassign:
        "Do not build JSX by reassigning local variables inside React components. Render the conditional UI inline or extract a component.",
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
