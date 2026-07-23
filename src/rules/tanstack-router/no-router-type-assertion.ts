import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { unwrapExpression } from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";
import {
  getCallTypeArguments,
  getJsxAttrValue,
  getNavOptionObjects,
  getObjectPropValue,
  hasTypeAssertionWrapper,
  isRouterHookCall,
  isRouterNavCall,
  isRouterNavJsx,
  programImportsTanstackRouter,
} from "../../utils/tanstack-router";

export type NoRouterTypeAssertionOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** Report when a `to`/`from` value or hook result is type-asserted. */
const reportIfAsserted = (
  context: {
    report: (descriptor: {
      messageId: "assertedToFrom" | "assertedHook";
      node: ESTree.Node;
    }) => void;
  },
  value: ESTree.Node | null | undefined,
  messageId: "assertedToFrom" | "assertedHook"
) => {
  if (value && hasTypeAssertionWrapper(value)) {
    context.report({ messageId, node: value });
  }
};

/**
 * Ban type assertions / explicit generics that bypass TanStack Router inference
 * on `to`/`from` and on router hook returns.
 */
export const noRouterTypeAssertion = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoRouterTypeAssertionOptions;
        allow = options[0]?.allow ?? [];
        if (
          !programImportsTanstackRouter(context.sourceCode.ast) ||
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      JSXOpeningElement(node) {
        if (!isRouterNavJsx(node)) {
          return;
        }
        reportIfAsserted(
          context,
          getJsxAttrValue(node, "to"),
          "assertedToFrom"
        );
        reportIfAsserted(
          context,
          getJsxAttrValue(node, "from"),
          "assertedToFrom"
        );
      },
      CallExpression(node) {
        if (isRouterNavCall(node)) {
          const [first] = node.arguments;
          if (first && first.type !== "SpreadElement") {
            for (const optionsObject of getNavOptionObjects(first)) {
              reportIfAsserted(
                context,
                getObjectPropValue(optionsObject, "to"),
                "assertedToFrom"
              );
              reportIfAsserted(
                context,
                getObjectPropValue(optionsObject, "from"),
                "assertedToFrom"
              );
            }
          }
        }

        if (!isRouterHookCall(node)) {
          return;
        }

        if (getCallTypeArguments(node)) {
          context.report({ messageId: "assertedHook", node });
        }

        const { parent } = node;
        // `const x: T = useSearch(...)`
        if (
          parent?.type === "VariableDeclarator" &&
          parent.id.type === "Identifier" &&
          parent.id.typeAnnotation
        ) {
          context.report({ messageId: "assertedHook", node: parent.id });
        }
      },
      TSAsExpression(node) {
        const expression = unwrapExpression(node.expression);
        if (
          expression?.type === "CallExpression" &&
          isRouterHookCall(expression)
        ) {
          context.report({ messageId: "assertedHook", node });
        }
      },
      TSTypeAssertion(node) {
        const expression = unwrapExpression(node.expression);
        if (
          expression?.type === "CallExpression" &&
          isRouterHookCall(expression)
        ) {
          context.report({ messageId: "assertedHook", node });
        }
      },
      TSNonNullExpression(node) {
        const expression = unwrapExpression(node.expression);
        if (
          expression?.type === "CallExpression" &&
          isRouterHookCall(expression)
        ) {
          context.report({ messageId: "assertedHook", node });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow type assertions and annotations that bypass TanStack Router inference",
    },
    messages: {
      assertedToFrom:
        "Do not type-assert `to` / `from`. Use a string-literal route path or typed `linkOptions`.",
      assertedHook:
        "Do not annotate or cast TanStack Router hook results. Let inference flow from `from` / the route API.",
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
