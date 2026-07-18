import { defineRule } from "@oxlint/plugins";

import {
  collectImportBindings,
  isBunSleepSyncCall,
  isInsideAsyncFunction,
} from "../../utils/bun";
import type { ImportedBinding } from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoBunSleepSyncInAsyncOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow `Bun.sleepSync` inside `async` functions — use `await Bun.sleep`.
 */
export const noBunSleepSyncInAsync = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    let bindings: ImportedBinding[] = [];

    return {
      before() {
        const options = context.options as NoBunSleepSyncInAsyncOptions;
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
        if (!isBunSleepSyncCall(node, bindings)) {
          return;
        }
        if (!isInsideAsyncFunction(node)) {
          return;
        }
        context.report({ messageId: "sleepSyncInAsync", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow Bun.sleepSync inside async functions; use await Bun.sleep",
    },
    messages: {
      sleepSyncInAsync:
        "Do not call `Bun.sleepSync` inside an `async` function — it blocks the thread. Prefer `await Bun.sleep(...)`.",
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
    type: "problem",
  },
});
