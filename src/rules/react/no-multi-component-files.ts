import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { isFunctionLike, isModuleLevelDeclaration } from "../../utils/ast";
import {
  isPrimaryComponentName,
  isTestFile,
  matchesAllow,
} from "../../utils/path";

export type NoMultiComponentFilesOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Keep one primary React component (PascalCase function) per file.
 *
 * Only module-level declarations count. `*Impl` / `*Provider` / `*Context`
 * suffixes are ignored.
 */
export const noMultiComponentFiles = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let count = 0;

    /** Count primary components declared at module scope. */
    const register = (node: ESTree.Node, name: string | null | undefined) => {
      if (!isPrimaryComponentName(name)) {
        return;
      }
      count += 1;
      if (count > 1) {
        context.report({ messageId: "multiple", node });
      }
    };

    return {
      before() {
        const options = context.options as NoMultiComponentFilesOptions;
        allow = options[0]?.allow ?? [];
        count = 0;
        const { filename } = context;

        if (!filename.endsWith(".tsx") && !filename.endsWith(".jsx")) {
          return false;
        }
        if (isTestFile(filename) || matchesAllow(filename, allow)) {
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
      description: "Disallow multiple primary React components in one file",
    },
    messages: {
      multiple: "Keep one primary React component per file.",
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
