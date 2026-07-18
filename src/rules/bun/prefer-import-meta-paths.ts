import { defineRule } from "@oxlint/plugins";

import { isIdentifierDefinition } from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferImportMetaPathsOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `import.meta.dir` / `import.meta.path` over `__dirname` / `__filename`.
 */
export const preferImportMetaPaths = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as PreferImportMetaPathsOptions;
        allow = options[0]?.allow ?? [];
        if (
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      Identifier(node) {
        if (node.name !== "__dirname" && node.name !== "__filename") {
          return;
        }
        if (isIdentifierDefinition(node)) {
          return;
        }
        const prefer =
          node.name === "__dirname" ? "import.meta.dir" : "import.meta.path";
        context.report({
          messageId: "preferImportMeta",
          data: { name: node.name, prefer },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer import.meta.dir/import.meta.path over __dirname/__filename",
    },
    messages: {
      preferImportMeta: "Prefer `{{prefer}}` over `{{name}}` in Bun ESM.",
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
