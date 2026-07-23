import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { isTestFile, matchesAllow } from "../../utils/path";
import {
  getJsxAttrValue,
  getNavOptionObjects,
  getObjectPropValue,
  getStaticRoutePathValue,
  isExternalHref,
  isRouterNavCall,
  isRouterNavJsx,
  isStaticRoutePath,
  programImportsTanstackRouter,
} from "../../utils/tanstack-router";

export type NoRouterHrefOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** Report banned in-app `href` values (external URL literals are allowed). */
const reportIfBannedHref = (
  context: {
    report: (descriptor: {
      messageId: "routerHref";
      node: ESTree.Node;
    }) => void;
  },
  hrefValue: ESTree.Node | null | undefined
) => {
  if (!hrefValue) {
    return;
  }
  if (isStaticRoutePath(hrefValue)) {
    const value = getStaticRoutePathValue(hrefValue);
    if (value !== null && isExternalHref(value)) {
      return;
    }
  }
  context.report({ messageId: "routerHref", node: hrefValue });
};

/**
 * Ban `href` on TanStack Router navigation APIs except external URL literals.
 * Prefer typed `to` + `params` / `search`.
 */
export const noRouterHref = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoRouterHrefOptions;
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
        reportIfBannedHref(context, getJsxAttrValue(node, "href"));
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
          reportIfBannedHref(
            context,
            getObjectPropValue(optionsObject, "href")
          );
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow `href` on TanStack Router navigation APIs except external URL literals",
    },
    messages: {
      routerHref:
        "Do not use `href` for in-app navigation. Prefer typed `to` with `params`/`search`. External links may use a literal `http(s):` / `mailto:` / `tel:` / `//` href.",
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
