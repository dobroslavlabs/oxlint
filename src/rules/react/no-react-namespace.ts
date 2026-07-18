import { defineRule } from "@oxlint/plugins";

import { isTestFile, matchesAllow } from "../../utils/path";

export type NoReactNamespaceOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer named React imports over `import * as React` / `import React` and
 * `React.*` member / type access.
 */
export const noReactNamespace = defineRule({
  createOnce(context) {
    let allow: string[] = [];
    /** Local bindings introduced as the React namespace / default import. */
    const reactBindings = new Set<string>();

    return {
      before() {
        const options = context.options as NoReactNamespaceOptions;
        allow = options[0]?.allow ?? [];
        reactBindings.clear();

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
        if (
          node.source.value !== "react" &&
          node.source.value !== "react/jsx-runtime"
        ) {
          return;
        }

        for (const specifier of node.specifiers) {
          if (specifier.type === "ImportNamespaceSpecifier") {
            reactBindings.add(specifier.local.name);
            context.report({ messageId: "namespaceImport", node: specifier });
            continue;
          }
          if (specifier.type === "ImportDefaultSpecifier") {
            reactBindings.add(specifier.local.name);
            context.report({ messageId: "defaultImport", node: specifier });
          }
        }
      },
      MemberExpression(node) {
        if (
          node.object.type === "Identifier" &&
          (reactBindings.has(node.object.name) || node.object.name === "React")
        ) {
          context.report({ messageId: "memberAccess", node });
        }
      },
      TSQualifiedName(node) {
        if (
          node.left.type === "Identifier" &&
          (reactBindings.has(node.left.name) || node.left.name === "React")
        ) {
          context.report({ messageId: "typeAccess", node });
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow React namespace / default imports; prefer named imports",
    },
    messages: {
      namespaceImport:
        'Import React APIs directly, e.g. `import { useState } from "react"`, instead of `import * as React from "react"`.',
      defaultImport:
        'Import React APIs directly, e.g. `import { useState } from "react"`, instead of `import React from "react"`.',
      memberAccess:
        "Use direct React imports instead of `React.*` namespace access.",
      typeAccess:
        "Use direct React type imports instead of `React.*` namespace types.",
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
