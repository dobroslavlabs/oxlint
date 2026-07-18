import { defineRule } from "@oxlint/plugins";

import {
  getEnclosingFunctionName,
  isAtModuleScope,
  isFunctionLike,
} from "../../utils/ast";
import { expressionContainsJsx } from "../../utils/jsx";
import { isComponentName, isTestFile, matchesAllow } from "../../utils/path";

export type NoJsxLocalConstantsInComponentsOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow assigning JSX to local `const` inside React components.
 */
export const noJsxLocalConstantsInComponents = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options =
          context.options as NoJsxLocalConstantsInComponentsOptions;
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
          node.parent.type !== "VariableDeclaration" ||
          node.parent.kind !== "const" ||
          isAtModuleScope(node) ||
          isFunctionLike(node.init)
        ) {
          return;
        }

        if (!expressionContainsJsx(node.init, context.sourceCode.visitorKeys)) {
          return;
        }

        const enclosing = getEnclosingFunctionName(node);
        if (!isComponentName(enclosing)) {
          return;
        }

        context.report({ messageId: "localConst", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow JSX assigned to local const inside React components",
    },
    messages: {
      localConst:
        "Do not assign JSX to local const variables inside React components. Render it inline or extract a component.",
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
