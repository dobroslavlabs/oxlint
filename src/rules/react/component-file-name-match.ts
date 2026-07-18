import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { isFunctionLike } from "../../utils/ast";
import {
  basenameWithoutExtension,
  isPrimaryComponentName,
  isTestFile,
  kebabToPascal,
  matchesAllow,
} from "../../utils/path";

export type ComponentFileNameMatchOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Primary exported React component name should match the kebab-case file basename.
 *
 * Only the first primary (non-`*Impl` / `*Provider` / `*Context`) export is checked.
 */
export const componentFileNameMatch = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let expected = "";
    let checkedPrimary = false;

    /** Check the first primary component export against the file basename. */
    const checkPrimary = (
      node: ESTree.Node,
      name: string | null | undefined
    ) => {
      if (checkedPrimary || !isPrimaryComponentName(name)) {
        return;
      }
      checkedPrimary = true;

      if (name !== expected) {
        context.report({
          messageId: "mismatch",
          data: { expected },
          node,
        });
      }
    };

    return {
      before() {
        const options = context.options as ComponentFileNameMatchOptions;
        allow = options[0]?.allow ?? [];
        checkedPrimary = false;
        const { filename } = context;

        if (!filename.endsWith(".tsx") && !filename.endsWith(".jsx")) {
          return false;
        }
        if (isTestFile(filename) || matchesAllow(filename, allow)) {
          return false;
        }

        expected = kebabToPascal(basenameWithoutExtension(filename));
        return expected.length === 0 ? false : undefined;
      },
      ExportNamedDeclaration(node) {
        const { declaration } = node;

        if (declaration?.type === "FunctionDeclaration") {
          checkPrimary(declaration.id ?? declaration, declaration.id?.name);
        }

        if (declaration?.type === "VariableDeclaration") {
          for (const declarator of declaration.declarations) {
            if (!isFunctionLike(declarator.init)) {
              continue;
            }
            if (declarator.id.type === "Identifier") {
              checkPrimary(declarator.id, declarator.id.name);
            }
          }
        }
      },
      ExportDefaultDeclaration(node) {
        const { declaration } = node;
        if (declaration.type === "FunctionDeclaration") {
          checkPrimary(declaration.id ?? declaration, declaration.id?.name);
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require the primary exported component name to match the file basename",
    },
    messages: {
      mismatch:
        "Primary component export should match the file basename: {{expected}}.",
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
