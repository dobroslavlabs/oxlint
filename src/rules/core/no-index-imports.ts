import { defineRule } from "@oxlint/plugins";

import { isTestFile, matchesAllow } from "../../utils/path";

export type NoIndexImportsOptions = [
  {
    /** Path substrings that skip the rule (importer files). */
    allow?: string[];
  }?,
];

/**
 * Disallow imports that resolve through an explicit `/index` path segment.
 */
export const noIndexImports = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoIndexImportsOptions;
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
      ImportDeclaration(node) {
        const source = node.source.value;
        if (
          typeof source === "string" &&
          /\/index(?<ext>\.[cm]?[jt]sx?)?$/u.test(source)
        ) {
          context.report({ messageId: "indexImport", node });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow importing through an explicit /index path; use the concrete module",
    },
    messages: {
      indexImport:
        "Import the concrete module path instead of an index entrypoint.",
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
