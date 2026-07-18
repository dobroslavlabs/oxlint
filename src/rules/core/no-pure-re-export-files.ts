import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  isIndexBasename,
  isTestFile,
  matchesAllow,
  slash,
} from "../../utils/path";

export type NoPureReExportFilesOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** True for `"use client"` / `"use server"` directive statements. */
const isDirectiveStatement = (statement: ESTree.Statement): boolean => {
  if (statement.type !== "ExpressionStatement") {
    return false;
  }
  const { expression } = statement;
  return (
    expression.type === "Literal" &&
    typeof expression.value === "string" &&
    (expression.value === "use client" || expression.value === "use server")
  );
};

/** True for `export … from` re-export statements. */
const isReExportStatement = (statement: ESTree.Statement): boolean => {
  if (statement.type === "ExportAllDeclaration") {
    return true;
  }
  return (
    statement.type === "ExportNamedDeclaration" &&
    statement.source !== null &&
    statement.declaration === null
  );
};

const isPureReExportProgram = (body: readonly ESTree.Statement[]): boolean => {
  const meaningful = body.filter(
    (statement) => !isDirectiveStatement(statement)
  );
  return (
    meaningful.length > 0 &&
    meaningful.every((statement) => isReExportStatement(statement))
  );
};

/**
 * Disallow non-index modules that only re-export from other files.
 */
export const noPureReExportFiles = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoPureReExportFilesOptions;
        allow = options[0]?.allow ?? [];
        const filename = slash(context.filename);

        if (
          isTestFile(filename) ||
          isIndexBasename(filename) ||
          matchesAllow(filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      Program(node) {
        if (isPureReExportProgram(node.body)) {
          context.report({ messageId: "reexport", node });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow pure re-export files; import the concrete module instead",
    },
    messages: {
      reexport:
        "Do not add pure re-export files. Import the concrete module directly instead of creating a pass-through re-export file.",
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
