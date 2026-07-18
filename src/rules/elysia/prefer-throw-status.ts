import { defineRule } from "@oxlint/plugins";

import { getCallName, unwrapExpression } from "../../utils/ast";
import {
  isInsideElysiaHandlerContext,
  programImportsElysia,
} from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferThrowStatusOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `status(...)` / `throw status(...)` over `throw new Error(...)` or
 * string throws inside Elysia handlers / lifecycle hooks.
 */
export const preferThrowStatus = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as PreferThrowStatusOptions;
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
      ThrowStatement(node) {
        if (!isInsideElysiaHandlerContext(node)) {
          return;
        }
        const argument = unwrapExpression(node.argument);
        if (!argument) {
          return;
        }

        if (
          argument.type === "CallExpression" &&
          getCallName(argument) === "status"
        ) {
          return;
        }

        if (
          argument.type === "NewExpression" &&
          argument.callee.type === "Identifier" &&
          argument.callee.name.endsWith("Error")
        ) {
          context.report({ messageId: "throwError", node });
          return;
        }

        if (argument.type === "Literal" && typeof argument.value === "string") {
          context.report({ messageId: "throwLiteral", node });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer status()/throw status() over throw new Error/string in Elysia handlers",
    },
    messages: {
      throwError:
        "Prefer `status(code, value)` or `throw status(code, value)` over `throw new Error(...)`.",
      throwLiteral:
        "Prefer `status(code, value)` or `throw status(code, value)` over throwing a string.",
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
