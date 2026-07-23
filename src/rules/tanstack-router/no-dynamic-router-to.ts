import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { isTestFile, matchesAllow } from "../../utils/path";
import {
  getJsxAttrValue,
  getNavOptionObjects,
  getObjectPropValue,
  isDynamicRoutePath,
  isRouterNavCall,
  isRouterNavJsx,
  programImportsTanstackRouter,
} from "../../utils/tanstack-router";

export type NoDynamicRouterToOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** Report when `to` is not a static string route path. */
const reportIfDynamicTo = (
  context: {
    report: (descriptor: { messageId: "dynamicTo"; node: ESTree.Node }) => void;
  },
  toValue: ESTree.Node | null | undefined
) => {
  if (!toValue) {
    return;
  }
  if (isDynamicRoutePath(toValue)) {
    context.report({ messageId: "dynamicTo", node: toValue });
  }
};

/**
 * Require static string-literal `to` on TanStack Router navigation APIs.
 * Prefer `to="/posts/$id"` + `params`, or typed `linkOptions` (spread / pass-through).
 */
export const noDynamicRouterTo = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoDynamicRouterToOptions;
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
        reportIfDynamicTo(context, getJsxAttrValue(node, "to"));
      },
      CallExpression(node) {
        if (!isRouterNavCall(node)) {
          return;
        }
        const [first] = node.arguments;
        if (!first || first.type === "SpreadElement") {
          return;
        }
        for (const optionsObject of getNavOptionObjects(first)) {
          reportIfDynamicTo(context, getObjectPropValue(optionsObject, "to"));
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require static string-literal `to` on TanStack Router Link/navigate/redirect APIs",
    },
    messages: {
      dynamicTo:
        'Use a string-literal route path for `to` (e.g. `"/posts/$postId"`) with `params`/`search`, or pass a typed `linkOptions(...)` object. Do not interpolate, concatenate, or pass a variable.',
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
