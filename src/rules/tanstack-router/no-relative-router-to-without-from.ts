import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { unwrapExpression } from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";
import {
  getJsxAttrValue,
  getNavOptionObjects,
  getObjectPropValue,
  getStaticRoutePathValue,
  isRelativeRoutePath,
  isRouterNavCall,
  isRouterNavJsx,
  isStaticRoutePath,
  jsxHasAttr,
  navigateBindingHasFrom,
  objectHasOwnProperty,
  programImportsTanstackRouter,
} from "../../utils/tanstack-router";

export type NoRelativeRouterToWithoutFromOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** True when static `to` is relative and therefore needs `from`. */
const needsFromForTo = (toValue: ESTree.Node | null | undefined): boolean => {
  if (!toValue || !isStaticRoutePath(toValue)) {
    return false;
  }
  const value = getStaticRoutePathValue(toValue);
  return value !== null && isRelativeRoutePath(value);
};

/**
 * Require `from` when using relative `to` (`.`, `..`, non-absolute paths).
 */
export const noRelativeRouterToWithoutFrom = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoRelativeRouterToWithoutFromOptions;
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
        const toValue = getJsxAttrValue(node, "to");
        if (!needsFromForTo(toValue) || !toValue) {
          return;
        }
        if (jsxHasAttr(node, "from")) {
          return;
        }
        context.report({ messageId: "missingFrom", node: toValue });
      },
      CallExpression(node) {
        if (!isRouterNavCall(node)) {
          return;
        }
        const [first] = node.arguments;
        if (!first || first.type === "SpreadElement") {
          return;
        }
        const optionObjects = getNavOptionObjects(first);
        if (optionObjects.length === 0) {
          return;
        }

        const callee = unwrapExpression(node.callee as ESTree.Expression);
        const bindingHasFrom =
          callee?.type === "Identifier" && navigateBindingHasFrom(callee);

        for (const optionsObject of optionObjects) {
          const toValue = getObjectPropValue(optionsObject, "to");
          if (!needsFromForTo(toValue) || !toValue) {
            continue;
          }
          if (objectHasOwnProperty(optionsObject, "from") || bindingHasFrom) {
            continue;
          }
          context.report({ messageId: "missingFrom", node: toValue });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require `from` when TanStack Router `to` is a relative path",
    },
    messages: {
      missingFrom:
        "Relative `to` requires `from` (e.g. `from={Route.fullPath}` or `useNavigate({ from })`) so resolution and types stay correct.",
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
