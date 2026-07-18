import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { getStaticPropertyName } from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";

/** Keys commonly read without a typed env module. */
export const DEFAULT_ALLOW_ENV_KEYS = [
  "NODE_ENV",
  "VITEST",
  "JEST_WORKER_ID",
] as const;

export type NoDirectProcessEnvOptions = [
  {
    /** Env keys allowed on `process.env` (default: NODE_ENV, VITEST, JEST_WORKER_ID). */
    allowKeys?: string[];
    /** Path substrings that skip the rule entirely. */
    allow?: string[];
  }?,
];

/** True when expression is `process.env`. */
const isProcessEnv = (node: ESTree.Expression | null | undefined): boolean =>
  node?.type === "MemberExpression" &&
  node.object.type === "Identifier" &&
  node.object.name === "process" &&
  getStaticPropertyName(node.property) === "env";

/**
 * Disallow direct `process.env` access; prefer typed env modules.
 */
export const noDirectProcessEnv = defineRule({
  createOnce(context) {
    let allowKeys = new Set<string>(DEFAULT_ALLOW_ENV_KEYS);
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoDirectProcessEnvOptions;
        allow = options[0]?.allow ?? [];
        allowKeys = new Set(options[0]?.allowKeys ?? DEFAULT_ALLOW_ENV_KEYS);

        if (
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      MemberExpression(node) {
        // Skip `process.env.FOO` parent — handled when visiting the outer member.
        if (
          isProcessEnv(node) &&
          node.parent.type === "MemberExpression" &&
          node.parent.object === node
        ) {
          return;
        }

        if (
          node.object.type === "MemberExpression" &&
          isProcessEnv(node.object)
        ) {
          const envKey = getStaticPropertyName(node.property);
          if (envKey && allowKeys.has(envKey)) {
            return;
          }
          context.report({ messageId: "direct", node });
          return;
        }

        if (
          isProcessEnv(node) ||
          isProcessEnv(node.object as ESTree.Expression)
        ) {
          context.report({ messageId: "direct", node });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow direct process.env access; use typed env modules instead",
    },
    messages: {
      direct: "Use typed env modules instead of direct process.env access.",
    },
    schema: [
      {
        type: "object",
        properties: {
          allowKeys: {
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
    type: "suggestion",
  },
});
