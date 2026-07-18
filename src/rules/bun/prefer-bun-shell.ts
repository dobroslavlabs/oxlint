import { defineRule } from "@oxlint/plugins";

import { unwrapExpression } from "../../utils/ast";
import {
  CHILD_PROCESS_SHELL_METHODS,
  collectImportBindings,
  DEFAULT_SHELL_PACKAGES,
  isChildProcessModule,
  resolveNamespacedCall,
} from "../../utils/bun";
import type { ImportedBinding } from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferBunShellOptions = [
  {
    /** Extra package names to flag (merged with defaults: `execa`). */
    packages?: string[];
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer Bun's `$` shell for string shell commands over `execa` /
 * `child_process.exec*`.
 */
export const preferBunShell = defineRule({
  createOnce(context) {
    let packages = new Set<string>(DEFAULT_SHELL_PACKAGES);
    let allow: string[] = [];
    let bindings: ImportedBinding[] = [];

    return {
      before() {
        const options = context.options as PreferBunShellOptions;
        packages = new Set([
          ...DEFAULT_SHELL_PACKAGES,
          ...(options[0]?.packages ?? []),
        ]);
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
      ImportDeclaration(node) {
        const source = node.source.value;
        if (typeof source !== "string" || !packages.has(source)) {
          return;
        }
        context.report({
          messageId: "preferShellPackage",
          data: { package: source },
          node: node.source,
        });
      },
      CallExpression(node) {
        const resolved = resolveNamespacedCall(node, bindings, {
          modules: isChildProcessModule,
          methods: CHILD_PROCESS_SHELL_METHODS,
        });
        if (!resolved) {
          return;
        }
        // Only flag string/template shell forms — array argv belongs to spawn.
        const [first] = node.arguments;
        if (!first || first.type === "SpreadElement") {
          return;
        }
        const argument = unwrapExpression(first as never);
        if (
          argument?.type !== "Literal" &&
          argument?.type !== "TemplateLiteral"
        ) {
          return;
        }
        context.report({
          messageId: "preferShellExec",
          data: { method: resolved.method },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer Bun $ shell over execa / child_process.exec for shell strings",
    },
    messages: {
      preferShellPackage:
        'Prefer `import { $ } from "bun"` and `` $`command` `` over `{{package}}`.',
      preferShellExec:
        'Prefer `` import { $ } from "bun"; await $`…` `` over `child_process.{{method}}()` for shell strings. For argv arrays, use `Bun.spawn`.',
    },
    schema: [
      {
        type: "object",
        properties: {
          packages: {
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
