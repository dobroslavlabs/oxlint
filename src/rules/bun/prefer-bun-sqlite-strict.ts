import { defineRule } from "@oxlint/plugins";

import {
  collectImportBindings,
  databaseOptionsHasStrictTrue,
  isBunSqliteDatabaseNew,
} from "../../utils/bun";
import type { ImportedBinding } from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferBunSqliteStrictOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `new Database(path, { strict: true })` so missing bind params throw.
 */
export const preferBunSqliteStrict = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let bindings: ImportedBinding[] = [];

    return {
      before() {
        const options = context.options as PreferBunSqliteStrictOptions;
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
      NewExpression(node) {
        if (!isBunSqliteDatabaseNew(node, bindings)) {
          return;
        }
        if (databaseOptionsHasStrictTrue(node)) {
          return;
        }
        context.report({ messageId: "preferStrict", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer bun:sqlite Database with { strict: true } for safer bindings",
    },
    messages: {
      preferStrict:
        "Prefer `new Database(path, { strict: true })` so missing query parameters throw instead of silently binding as null.",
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
