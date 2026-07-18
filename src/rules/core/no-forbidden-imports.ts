import { defineRule } from "@oxlint/plugins";

import { isTestFile, matchesAllow } from "../../utils/path";
import { readRuleOptionObject } from "../../utils/rule-options";

export interface ForbiddenImportPath {
  /** Exact module specifier to ban (e.g. `lucide-react`). */
  name: string;
  /** Custom message; defaults to a generic forbidden-import message. */
  message?: string;
}

export interface ForbiddenImportPattern {
  /** RegExp source matched against the full import source string. */
  regex: string;
  /** Custom message; defaults to a generic forbidden-import message. */
  message?: string;
}

export type NoForbiddenImportsOptions = readonly [
  {
    /** Exact module names to ban. */
    paths?: readonly ForbiddenImportPath[];
    /** Regex patterns matched against import sources. */
    patterns?: readonly ForbiddenImportPattern[];
    /** Path substrings that skip the rule for the whole file. */
    allow?: readonly string[];
  }?,
];

/**
 * Ban configured import sources (exact names and/or regex patterns).
 *
 * Does nothing until `paths` and/or `patterns` are provided — enable in a
 * preset or config with your own denylist (design-system swaps, etc.).
 */
export const noForbiddenImports = defineRule({
  createOnce(context) {
    let paths: readonly ForbiddenImportPath[] = [];
    let patterns: { regex: RegExp; message?: string }[] = [];
    let allow: readonly string[] = [];

    return {
      before() {
        const options = readRuleOptionObject<
          NonNullable<NoForbiddenImportsOptions[0]>
        >(context.options);
        paths = options?.paths ?? [];
        allow = options?.allow ?? [];
        patterns = (options?.patterns ?? []).flatMap((entry) => {
          try {
            const compiled: { regex: RegExp; message?: string } = {
              regex: new RegExp(entry.regex, "u"),
            };
            if (entry.message !== undefined) {
              compiled.message = entry.message;
            }
            return [compiled];
          } catch {
            return [];
          }
        });

        if (
          (paths.length === 0 && patterns.length === 0) ||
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
        if (typeof source !== "string") {
          return;
        }

        for (const path of paths) {
          if (source === path.name) {
            context.report({
              messageId: path.message ? "custom" : "forbidden",
              data: {
                source,
                message: path.message ?? "",
              },
              node: node.source,
            });
            return;
          }
        }

        for (const pattern of patterns) {
          if (pattern.regex.test(source)) {
            context.report({
              messageId: pattern.message ? "custom" : "forbidden",
              data: {
                source,
                message: pattern.message ?? "",
              },
              node: node.source,
            });
            return;
          }
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow configured import sources (exact names and regex patterns)",
    },
    messages: {
      forbidden: "Importing `{{source}}` is not allowed.",
      custom: "{{message}}",
    },
    schema: [
      {
        type: "object",
        properties: {
          paths: {
            type: "array",
            items: {
              type: "object",
              properties: {
                name: { type: "string", minLength: 1 },
                message: { type: "string", minLength: 1 },
              },
              required: ["name"],
              additionalProperties: false,
            },
          },
          patterns: {
            type: "array",
            items: {
              type: "object",
              properties: {
                regex: { type: "string", minLength: 1 },
                message: { type: "string", minLength: 1 },
              },
              required: ["regex"],
              additionalProperties: false,
            },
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
