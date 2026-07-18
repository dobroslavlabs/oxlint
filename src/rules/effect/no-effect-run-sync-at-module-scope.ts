import { defineRule } from "@oxlint/plugins";

import { getCallName, isAtModuleScope } from "../../utils/ast";
import { isEffectRunSyncCall } from "../../utils/effect";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoEffectRunSyncAtModuleScopeOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow top-level `Effect.runSync(...)` — blocking module init.
 */
export const noEffectRunSyncAtModuleScope = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoEffectRunSyncAtModuleScopeOptions;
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
        const callName = getCallName(node);
        if (!isEffectRunSyncCall(callName)) {
          return;
        }
        if (!isAtModuleScope(node)) {
          return;
        }
        context.report({
          messageId: "moduleRunSync",
          data: { name: callName ?? "runSync" },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow Effect.runSync at module scope; avoid blocking module initialization",
    },
    messages: {
      moduleRunSync:
        "Do not call `{{name}}` at module scope. Run Effects lazily or at an explicit boundary.",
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
