import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { isFunctionLike } from "../../utils/ast";
import {
  getElysiaRouteHandler,
  getElysiaRouteHookObject,
  getElysiaRouteMethod,
  objectHasOwnProperty,
  programImportsElysia,
  subtreeUsesElysiaStatus,
} from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export type RequireResponseSchemaOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * When a route handler uses `status(...)`, require a `response` schema on the
 * route hook for OpenAPI / Eden typing.
 */
export const requireResponseSchema = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as RequireResponseSchemaOptions;
        allow = options[0]?.allow ?? [];
        if (
          !programImportsElysia(context.sourceCode.ast) ||
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      CallExpression(node) {
        const method = getElysiaRouteMethod(node);
        if (!method) {
          return;
        }

        const handler = getElysiaRouteHandler(node);
        if (!handler) {
          return;
        }

        const handlerNode: ESTree.Node = handler;
        if (!isFunctionLike(handlerNode)) {
          return;
        }

        if (!subtreeUsesElysiaStatus(handlerNode)) {
          return;
        }

        const hook = getElysiaRouteHookObject(node);
        if (hook && objectHasOwnProperty(hook, "response")) {
          return;
        }
        // Spreads may include response — skip noisy FPs.
        if (
          hook?.properties.some((property) => property.type === "SpreadElement")
        ) {
          return;
        }

        context.report({
          messageId: "missingResponse",
          data: { method },
          node: hook ?? node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require response schema when an Elysia handler uses status()",
    },
    messages: {
      missingResponse:
        "Elysia `.{{method}}()` uses `status()` — declare a `response` schema for typed status codes.",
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
