import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  chainIncludesListen,
  elysiaOptionsHasName,
  isNewElysiaExpression,
  programImportsElysia,
} from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export type RequirePluginNameOptions = [
  {
    /**
     * Extra path substrings treated as app entrypoints (may omit `name`).
     * Merged with defaults: `/main.ts`, `/server.ts`, `/index.ts`, `/app.ts`,
     * `/modules/`, `/controllers/`, `/routes/`.
     */
    allow?: string[];
  }?,
];

const DEFAULT_ENTRY_ALLOW = [
  "/main.ts",
  "/server.ts",
  "/index.ts",
  "/app.ts",
  "/modules/",
  "/controllers/",
  "/routes/",
] as const;

/** True when the node is an exported Elysia instance binding. */
const isExportedElysiaInstance = (node: ESTree.Node): boolean => {
  let current: ESTree.Node | null | undefined = node;
  while (current) {
    if (
      current.type === "ExportNamedDeclaration" ||
      current.type === "ExportDefaultDeclaration"
    ) {
      return true;
    }
    if (
      current.type === "VariableDeclarator" &&
      current.parent.type === "VariableDeclaration" &&
      current.parent.parent.type === "ExportNamedDeclaration"
    ) {
      return true;
    }
    current = current.parent;
  }
  return false;
};

/**
 * Require `{ name: "…" }` on **exported** `new Elysia(...)` plugins so
 * lifecycle deduplication works. Skips `.listen(...)` chains and entry paths.
 */
export const requirePluginName = defineRule({
  createOnce(context) {
    let allow: string[] = [...DEFAULT_ENTRY_ALLOW];

    return {
      before() {
        const options = context.options as RequirePluginNameOptions;
        allow = [...DEFAULT_ENTRY_ALLOW, ...(options[0]?.allow ?? [])];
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
      NewExpression(node) {
        if (!isNewElysiaExpression(node)) {
          return;
        }
        if (elysiaOptionsHasName(node)) {
          return;
        }
        if (chainIncludesListen(node)) {
          return;
        }
        // Local feature controllers are fine; exported plugins need a name.
        if (!isExportedElysiaInstance(node)) {
          return;
        }
        context.report({ messageId: "missingName", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require name on exported new Elysia() plugin instances for deduplication",
    },
    messages: {
      missingName:
        'Provide `{ name: "…" }` on exported `new Elysia(...)` plugins so lifecycle can be deduplicated when reused.',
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
