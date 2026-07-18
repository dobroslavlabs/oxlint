import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { getCallName, unwrapExpression } from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";

/** Default failure APIs that must not receive `new Error(...)`. */
export const DEFAULT_FAIL_METHODS = ["Effect.fail", "Result.err"] as const;

export type NoGenericErrorInFailOptions = [
  {
    /**
     * Fully-qualified call names to check (default: `Effect.fail`, `Result.err`).
     */
    methods?: string[];
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** True when expression is `new Error(...)`. */
const isGenericErrorConstruction = (
  node: ESTree.Expression | null | undefined
): boolean => {
  const expression = unwrapExpression(node);
  return (
    expression?.type === "NewExpression" &&
    expression.callee.type === "Identifier" &&
    expression.callee.name === "Error"
  );
};

/**
 * Disallow `new Error(...)` inside failure helpers like `Effect.fail` /
 * `Result.err` — require tagged/domain errors instead.
 */
export const noGenericErrorInFail = defineRule({
  createOnce(context) {
    let methods = new Set<string>(DEFAULT_FAIL_METHODS);
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoGenericErrorInFailOptions;
        methods = new Set(options[0]?.methods ?? DEFAULT_FAIL_METHODS);
        allow = options[0]?.allow ?? [];

        if (
          methods.size === 0 ||
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      CallExpression(node) {
        const callName = getCallName(node);
        if (!callName || !methods.has(callName)) {
          return;
        }

        const [argument] = node.arguments;
        if (
          !argument ||
          argument.type === "SpreadElement" ||
          !isGenericErrorConstruction(argument)
        ) {
          return;
        }

        context.report({
          messageId: "genericError",
          data: { method: callName },
          node: unwrapExpression(argument) ?? node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow new Error() inside Effect.fail / Result.err; use tagged errors",
    },
    messages: {
      genericError:
        "Do not pass `new Error(...)` to `{{method}}`. Use a tagged/domain error instead.",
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
