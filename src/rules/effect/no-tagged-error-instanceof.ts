import { defineRule } from "@oxlint/plugins";

import { unwrapExpression } from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoTaggedErrorInstanceofOptions = [
  {
    /**
     * Class name suffix that identifies domain/tagged errors.
     * Default: `"Error"` (excludes the built-in `Error` itself).
     */
    suffix?: string;
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow `instanceof SomeError` for domain/tagged errors — prefer
 * `Effect.catchTag` / `catchTags` (or equivalent tag matching).
 */
export const noTaggedErrorInstanceof = defineRule({
  createOnce(context) {
    let suffix = "Error";
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoTaggedErrorInstanceofOptions;
        suffix = options[0]?.suffix ?? "Error";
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
      BinaryExpression(node) {
        if (node.operator !== "instanceof") {
          return;
        }

        const right = unwrapExpression(node.right);
        if (right?.type !== "Identifier") {
          return;
        }

        const { name } = right;
        if (name === "Error" || !name.endsWith(suffix)) {
          return;
        }

        context.report({
          messageId: "instanceofCheck",
          data: { name },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow instanceof checks on tagged/domain errors; use catchTag instead",
    },
    messages: {
      instanceofCheck:
        "Do not use `instanceof {{name}}` for tagged/domain errors. Use Effect.catchTag/catchTags (or tag matching) instead.",
    },
    schema: [
      {
        type: "object",
        properties: {
          suffix: { type: "string", minLength: 1 },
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
