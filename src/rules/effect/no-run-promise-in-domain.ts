import { defineRule } from "@oxlint/plugins";

import { getCallName } from "../../utils/ast";
import {
  DEFAULT_EFFECT_BOUNDARY_ALLOW,
  isEffectRunPromiseCall,
} from "../../utils/effect";
import { isTestFile, matchesAllow } from "../../utils/path";

export { DEFAULT_EFFECT_BOUNDARY_ALLOW as DEFAULT_RUN_PROMISE_BOUNDARY_ALLOW } from "../../utils/effect";

export type NoRunPromiseInDomainOptions = [
  {
    /**
     * Path substrings where `runPromise` is allowed (boundaries).
     * Defaults to common route/runtime/cli entrypoints.
     */
    allow?: string[];
  }?,
];

/**
 * Disallow `Effect.runPromise*` / `*.runPromise*` outside allowlisted
 * boundaries — keep Effect programs in Effect until the edge.
 */
export const noRunPromiseInDomain = defineRule({
  createOnce(context) {
    let allow: string[] = [...DEFAULT_EFFECT_BOUNDARY_ALLOW];

    return {
      before() {
        const options = context.options as NoRunPromiseInDomainOptions;
        allow = options[0]?.allow ?? [...DEFAULT_EFFECT_BOUNDARY_ALLOW];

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
        if (!isEffectRunPromiseCall(callName)) {
          return;
        }
        context.report({
          messageId: "runPromise",
          data: { name: callName ?? "runPromise" },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow Effect.runPromise outside boundary files; return Effect from domain code",
    },
    messages: {
      runPromise:
        "Do not call `{{name}}` in domain code. Run Effects only at framework boundaries (routes, CLI, runtime).",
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
