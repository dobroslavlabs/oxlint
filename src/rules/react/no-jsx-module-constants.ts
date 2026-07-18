import { defineRule } from "@oxlint/plugins";

import { isAtModuleScope, isFunctionLike } from "../../utils/ast";
import { expressionContainsJsx } from "../../utils/jsx";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoJsxModuleConstantsOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow assigning JSX to module-level `const` variables.
 */
export const noJsxModuleConstants = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoJsxModuleConstantsOptions;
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
          !isAtModuleScope(node) ||
          isFunctionLike(node.init)
        ) {
          return;
        }

        if (!expressionContainsJsx(node.init, context.sourceCode.visitorKeys)) {
          return;
        }

        context.report({ messageId: "moduleConst", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow JSX assigned to module-level const; extract a component instead",
    },
    messages: {
      moduleConst:
        "Do not assign JSX to module-level const variables. Extract a component file and render it with JSX instead.",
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
