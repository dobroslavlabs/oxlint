import { defineRule } from "@oxlint/plugins";

import {
  DEFAULT_SCHEMA_REQUIRED_METHODS,
  getEnclosingElysiaGuardHook,
  getElysiaRouteHookObject,
  getElysiaRouteMethod,
  programImportsElysia,
  routeHookHasSchema,
} from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export { DEFAULT_SCHEMA_REQUIRED_METHODS } from "../../utils/elysia";

export type RequireRouteSchemaOptions = [
  {
    /**
     * Route methods that must declare a request schema.
     * Default: `post`, `put`, `patch`.
     */
    methods?: string[];
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Require request validation schemas (`body` / `query` / `params` / …)
 * on mutating Elysia routes (honors enclosing `.guard()` / `.group()` schemas).
 */
export const requireRouteSchema = defineRule({
  createOnce(context) {
    let methods = new Set<string>(DEFAULT_SCHEMA_REQUIRED_METHODS);
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as RequireRouteSchemaOptions;
        methods = new Set(
          (options[0]?.methods ?? DEFAULT_SCHEMA_REQUIRED_METHODS).map(
            (method) => method.toLowerCase()
          )
        );
        allow = options[0]?.allow ?? [];
        if (
          methods.size === 0 ||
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
        if (!method || !methods.has(method)) {
          return;
        }
        const hook = getElysiaRouteHookObject(node);
        if (routeHookHasSchema(hook)) {
          return;
        }
        if (routeHookHasSchema(getEnclosingElysiaGuardHook(node))) {
          return;
        }
        context.report({
          messageId: "missingSchema",
          data: { method },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require body/query/params/headers/cookie schema on mutating Elysia routes",
    },
    messages: {
      missingSchema:
        "Elysia `.{{method}}()` should declare a request schema (`body`, `query`, `params`, `headers`, or `cookie`).",
    },
    schema: [
      {
        type: "object",
        properties: {
          methods: {
            type: "array",
            items: { type: "string", minLength: 1 },
            uniqueItems: true,
          },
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
