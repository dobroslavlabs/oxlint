import { defineRule } from "@oxlint/plugins";

import {
  collectImportBindings,
  FS_WRITE_METHODS,
  isFsModule,
  resolveNamespacedCall,
} from "../../utils/bun";
import type { ImportedBinding } from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferBunWriteOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `Bun.write(path, data)` over `fs.writeFile*`.
 * Does not flag `appendFile*` (use FileSink / `node:fs` for append).
 */
export const preferBunWrite = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let bindings: ImportedBinding[] = [];

    return {
      before() {
        const options = context.options as PreferBunWriteOptions;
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
          methods: FS_WRITE_METHODS,
        });
        if (!resolved) {
          return;
        }
        context.report({
          messageId: "preferBunWrite",
          data: { method: resolved.method },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description: "Prefer Bun.write() over fs.writeFile/writeFileSync",
    },
    messages: {
      preferBunWrite:
        "Prefer `Bun.write(path, data)` over `{{method}}()`. For appends, use a `FileSink` or `node:fs` `appendFile`.",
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
