import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { isFunctionLike, isModuleLevelDeclaration } from "../../utils/ast";
import {
  basenameWithoutExtension,
  hookNameFromBasename,
  isHookFile,
  isHookName,
  matchesAllow,
} from "../../utils/path";

export type HookFileNameMatchOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Hook declaration in a `use-*.ts(x)` file must match the basename.
 */
export const hookFileNameMatch = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let expected: string | null = null;

    /** Compare a hook name against the expected basename-derived name. */
    const checkName = (node: ESTree.Node, name: string | null | undefined) => {
      if (!isHookName(name) || !expected || name === expected) {
        return;
      }
      context.report({
        messageId: "mismatch",
        data: { expected },
        node,
      });
    };

    return {
      before() {
        const options = context.options as HookFileNameMatchOptions;
        allow = options[0]?.allow ?? [];
        const { filename } = context;

        if (!isHookFile(filename) || matchesAllow(filename, allow)) {
          return false;
        }

        expected = hookNameFromBasename(basenameWithoutExtension(filename));
        return expected ? undefined : false;
      },
      FunctionDeclaration(node) {
        if (!isModuleLevelDeclaration(node)) {
          return;
        }
        checkName(node.id ?? node, node.id?.name);
      },
      VariableDeclarator(node) {
        if (
          !isFunctionLike(node.init) ||
          !isModuleLevelDeclaration(node) ||
          node.id.type !== "Identifier"
        ) {
          return;
        }
        checkName(node.id, node.id.name);
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require hook declarations in use-*.ts(x) files to match the basename",
    },
    messages: {
      mismatch: "Hook file basename should match the hook name: {{expected}}.",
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
