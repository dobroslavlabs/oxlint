import { defineRule } from "@oxlint/plugins";

import { DEFAULT_SQLITE_PACKAGES } from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferBunSqliteOptions = [
  {
    /** Extra package names to flag (merged with defaults). */
    packages?: string[];
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer built-in `bun:sqlite` over third-party SQLite drivers.
 */
export const preferBunSqlite = defineRule({
  createOnce(context) {
    let packages = new Set<string>(DEFAULT_SQLITE_PACKAGES);
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as PreferBunSqliteOptions;
        packages = new Set([
          ...DEFAULT_SQLITE_PACKAGES,
          ...(options[0]?.packages ?? []),
        ]);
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
        if (typeof source !== "string" || !packages.has(source)) {
          return;
        }
        context.report({
          messageId: "preferBunSqlite",
          data: { package: source },
          node: node.source,
        });
      },
      // Also cover require("better-sqlite3")
      CallExpression(node) {
        const { callee } = node;
        if (callee.type !== "Identifier" || callee.name !== "require") {
          return;
        }
        const [first] = node.arguments;
        if (
          !first ||
          first.type !== "Literal" ||
          typeof first.value !== "string" ||
          !packages.has(first.value)
        ) {
          return;
        }
        context.report({
          messageId: "preferBunSqlite",
          data: { package: first.value },
          node: first,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer bun:sqlite Database over better-sqlite3/sqlite3 packages",
    },
    messages: {
      preferBunSqlite:
        'Prefer `import { Database } from "bun:sqlite"` over `{{package}}`.',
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
