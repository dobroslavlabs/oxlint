import { defineRule } from "@oxlint/plugins";

import { isTestFile, matchesAllow } from "../../utils/path";
import {
  hasFromOrStrictFalse,
  isBareRouterHookCall,
  programImportsTanstackRouter,
} from "../../utils/tanstack-router";

export type RequireRouterHookFromOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Require `from` or `strict: false` on bare TanStack Router hooks
 * (`useNavigate`, `useParams`, `useSearch`, …). `Route.useX()` is allowed.
 */
export const requireRouterHookFrom = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as RequireRouterHookFromOptions;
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
      CallExpression(node) {
        if (!isBareRouterHookCall(node)) {
          return;
        }
        const [first] = node.arguments;
        if (
          first &&
          first.type !== "SpreadElement" &&
          hasFromOrStrictFalse(first)
        ) {
          return;
        }
        context.report({ messageId: "missingFrom", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require `from` or `strict: false` on bare TanStack Router hooks",
    },
    messages: {
      missingFrom:
        "Pass `from` (e.g. `Route.fullPath`) to narrow types, or `strict: false` for shared components. Prefer `Route.useParams()` / `getRouteApi(...).useSearch()` when inside a route file.",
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
