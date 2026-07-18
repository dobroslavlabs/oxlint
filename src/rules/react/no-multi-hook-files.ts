import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { isFunctionLike, isModuleLevelDeclaration } from "../../utils/ast";
import { isHookFile, isHookName, matchesAllow } from "../../utils/path";

export type NoMultiHookFilesOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Keep one React hook per `use-*.ts(x)` file.
 */
export const noMultiHookFiles = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let count = 0;

    /** Count hook declarations at module scope. */
    const register = (node: ESTree.Node, name: string | null | undefined) => {
      if (!isHookName(name)) {
        return;
      }
      count += 1;
      if (count > 1) {
        context.report({ messageId: "multiple", node });
      }
    };

    return {
      before() {
        const options = context.options as NoMultiHookFilesOptions;
        allow = options[0]?.allow ?? [];
        count = 0;
        const { filename } = context;

        if (!isHookFile(filename) || matchesAllow(filename, allow)) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      FunctionDeclaration(node) {
        if (!isModuleLevelDeclaration(node)) {
          return;
        }
        register(node.id ?? node, node.id?.name);
      },
      VariableDeclarator(node) {
        if (
          !isFunctionLike(node.init) ||
          !isModuleLevelDeclaration(node) ||
          node.id.type !== "Identifier"
        ) {
          return;
        }
        register(node.id, node.id.name);
      },
    };
  },
  meta: {
    docs: {
      description: "Disallow multiple React hooks in one use-*.ts(x) file",
    },
    messages: {
      multiple: "Keep one React hook per use-*.ts or use-*.tsx file.",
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
