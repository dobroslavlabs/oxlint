import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { getStaticPropertyName, unwrapExpression } from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";
import { programImportsTanstackRouter } from "../../utils/tanstack-router";

export type NoImperativeLocationNavigationOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

type Expression = ESTree.Expression;

/** True for `location` or `*.location` receivers. */
const isLocationObject = (node: Expression | null | undefined): boolean => {
  const expression = unwrapExpression(node);
  if (!expression) {
    return false;
  }
  if (expression.type === "Identifier" && expression.name === "location") {
    return true;
  }
  if (expression.type === "MemberExpression") {
    return getStaticPropertyName(expression.property) === "location";
  }
  return false;
};

/** True for `history` or `*.history` receivers (incl. `router.history`). */
const isHistoryObject = (node: Expression | null | undefined): boolean => {
  const expression = unwrapExpression(node);
  if (!expression) {
    return false;
  }
  if (expression.type === "Identifier" && expression.name === "history") {
    return true;
  }
  return (
    expression.type === "MemberExpression" &&
    getStaticPropertyName(expression.property) === "history"
  );
};

const LOCATION_MUTATORS = new Set(["assign", "replace", "reload"]);
const HISTORY_MUTATORS = new Set([
  "pushState",
  "replaceState",
  "push",
  "replace",
]);

/**
 * Ban imperative `location` / `history` navigation when TanStack Router is in use.
 */
export const noImperativeLocationNavigation = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options =
          context.options as NoImperativeLocationNavigationOptions;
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
      AssignmentExpression(node) {
        if (node.operator !== "=") {
          return;
        }
        const left = unwrapExpression(node.left as Expression);
        if (left?.type !== "MemberExpression") {
          return;
        }
        const prop = getStaticPropertyName(left.property);
        // location.href = … / window.location.href = …
        if (prop === "href" && isLocationObject(left.object as Expression)) {
          context.report({ messageId: "imperative", node });
          return;
        }
        // window.location = … / globalThis.location = …
        if (prop === "location") {
          const object = unwrapExpression(left.object as Expression);
          if (
            object?.type === "Identifier" &&
            (object.name === "window" || object.name === "globalThis")
          ) {
            context.report({ messageId: "imperative", node });
          }
        }
      },
      CallExpression(node) {
        const callee = unwrapExpression(node.callee as Expression);
        if (callee?.type !== "MemberExpression") {
          return;
        }
        const method = getStaticPropertyName(callee.property);
        if (!method) {
          return;
        }
        const object = callee.object as Expression;
        if (LOCATION_MUTATORS.has(method) && isLocationObject(object)) {
          context.report({ messageId: "imperative", node });
          return;
        }
        if (HISTORY_MUTATORS.has(method) && isHistoryObject(object)) {
          context.report({ messageId: "imperative", node });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow imperative location/history navigation when using TanStack Router",
    },
    messages: {
      imperative:
        "Do not use `location` / `history` for in-app navigation. Prefer `Link`, `navigate`, `redirect`, or `router.navigate({ to, params })`.",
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
