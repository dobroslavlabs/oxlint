import { defineRule } from "@oxlint/plugins";

import {
  getCallName,
  getMemberRootName,
  getStaticPropertyName,
  unwrapExpression,
} from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";

const FORMAT_METHODS = new Set(["email", "url", "uuid"]);

export type ZodModernFormatValidatorsOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer Zod top-level format helpers (`z.email()`) over `z.string().email()`.
 */
export const zodModernFormatValidators = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as ZodModernFormatValidatorsOptions;
        allow = options[0]?.allow ?? [];
        if (
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      CallExpression(node) {
        const callee = unwrapExpression(node.callee);
        if (callee?.type !== "MemberExpression") {
          return;
        }

        const method = getStaticPropertyName(callee.property);
        if (!method || !FORMAT_METHODS.has(method)) {
          return;
        }

        const object = unwrapExpression(callee.object);
        if (
          object?.type === "CallExpression" &&
          (getCallName(object) ?? "").split(".").at(-1) === "string" &&
          getMemberRootName(object.callee) === "z"
        ) {
          context.report({
            messageId: "preferTopLevel",
            data: { method },
            node,
          });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer z.email() / z.url() / z.uuid() over z.string().email() style chains",
    },
    messages: {
      preferTopLevel: "Use z.{{method}}() instead of z.string().{{method}}().",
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
