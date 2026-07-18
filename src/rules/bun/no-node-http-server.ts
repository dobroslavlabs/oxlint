import { defineRule } from "@oxlint/plugins";

import { collectImportBindings, isHttpCreateServerCall } from "../../utils/bun";
import type { ImportedBinding } from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoNodeHttpServerOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow Node `http(s).createServer` — prefer `Bun.serve` or a Bun-native
 * framework (Elysia, Hono, …).
 */
export const noNodeHttpServer = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let bindings: ImportedBinding[] = [];

    return {
      before() {
        const options = context.options as NoNodeHttpServerOptions;
        allow = options[0]?.allow ?? [];
        if (
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        bindings = collectImportBindings(context.sourceCode.ast);
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      CallExpression(node) {
        if (!isHttpCreateServerCall(node, bindings)) {
          return;
        }
        context.report({ messageId: "nodeHttpServer", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow node:http(s) createServer; prefer Bun.serve or a Bun framework",
    },
    messages: {
      nodeHttpServer:
        "Prefer `Bun.serve({…})` or a Bun-native framework (Elysia, Hono, …) over `http.createServer` / `https.createServer`.",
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
