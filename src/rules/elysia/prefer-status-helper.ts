import { defineRule } from "@oxlint/plugins";

import { getStaticPropertyName, unwrapExpression } from "../../utils/ast";
import {
  isInsideElysiaHandlerContext,
  programImportsElysia,
} from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferStatusHelperOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `status(code, value)` over `set.status = code` in Elysia handlers /
 * lifecycle hooks for typed responses / Eden narrowing.
 */
export const preferStatusHelper = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as PreferStatusHelperOptions;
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
      AssignmentExpression(node) {
        if (node.operator !== "=") {
          return;
        }
        const left = unwrapExpression(node.left as never);
        if (left?.type !== "MemberExpression") {
          return;
        }
        const property = left.computed
          ? left.property.type === "Literal" && left.property.value === "status"
          : getStaticPropertyName(left.property) === "status";
        if (!property) {
          return;
        }
        const object = unwrapExpression(left.object as never);
        if (object?.type !== "Identifier" || object.name !== "set") {
          return;
        }
        if (!isInsideElysiaHandlerContext(node)) {
          return;
        }
        context.report({ messageId: "preferStatus", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer status(code, value) over set.status in Elysia handlers",
    },
    messages: {
      preferStatus:
        "Prefer `status(code, value)` over `set.status`. It preserves response typing and Eden narrowing.",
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
