import { defineRule } from "@oxlint/plugins";

import {
  collectImportBindings,
  FS_READ_METHODS,
  isFsModule,
  resolveNamespacedCall,
} from "../../utils/bun";
import type { ImportedBinding } from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferBunFileReadOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `Bun.file(path).text()` / `.json()` / `.bytes()` over `fs.readFile*`.
 * Directory APIs (`readdir`, `mkdir`, …) stay on `node:fs` per Bun docs.
 */
export const preferBunFileRead = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let bindings: ImportedBinding[] = [];

    return {
      before() {
        const options = context.options as PreferBunFileReadOptions;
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
        const resolved = resolveNamespacedCall(node, bindings, {
          modules: isFsModule,
          methods: FS_READ_METHODS,
        });
        if (!resolved) {
          return;
        }
        context.report({
          messageId: "preferBunFile",
          data: { method: resolved.method },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer Bun.file() over fs.readFile/readFileSync for reading file contents",
    },
    messages: {
      preferBunFile:
        "Prefer `Bun.file(path).text()` / `.json()` / `.bytes()` over `{{method}}()`. Use `node:fs` for directories (`readdir`, `mkdir`, …).",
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
