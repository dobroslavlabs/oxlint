import { defineRule } from "@oxlint/plugins";

import {
  CHILD_PROCESS_METHODS,
  collectImportBindings,
  isChildProcessModule,
  resolveNamespacedCall,
} from "../../utils/bun";
import type { ImportedBinding } from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferBunSpawnOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `Bun.spawn` / `Bun.spawnSync` over `child_process` APIs.
 */
export const preferBunSpawn = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let bindings: ImportedBinding[] = [];

    return {
      before() {
        const options = context.options as PreferBunSpawnOptions;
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
          modules: isChildProcessModule,
          methods: CHILD_PROCESS_METHODS,
        });
        if (!resolved) {
          return;
        }
        const prefer =
          resolved.method === "spawnSync" || resolved.method === "execFileSync"
            ? "Bun.spawnSync"
            : "Bun.spawn";
        context.report({
          messageId: "preferBunSpawn",
          data: { method: resolved.method, prefer },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer Bun.spawn/Bun.spawnSync over child_process spawn/fork/execFile",
    },
    messages: {
      preferBunSpawn:
        'Prefer `{{prefer}}([...])` over `child_process.{{method}}()`. For shell strings, prefer `import { $ } from "bun"`.',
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
