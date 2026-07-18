import { defineRule } from "@oxlint/plugins";

import { isTestFile, matchesAllow } from "../../utils/path";

export type NoSingletonServiceExportOptions = [
  {
    /**
     * Exported binding name suffix that identifies services.
     * Default: `"Service"`.
     */
    suffix?: string;
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Disallow `export const fooService = new FooService()` singletons —
 * prefer Effect `Context.Service` classes with live layers.
 */
export const noSingletonServiceExport = defineRule({
  createOnce(context) {
    let suffix = "Service";
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoSingletonServiceExportOptions;
        suffix = options[0]?.suffix ?? "Service";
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
      ExportNamedDeclaration(node) {
        const { declaration } = node;
        if (declaration?.type !== "VariableDeclaration") {
          return;
        }
        for (const declarator of declaration.declarations) {
          if (
            declarator.id.type === "Identifier" &&
            declarator.id.name.endsWith(suffix) &&
            declarator.init?.type === "NewExpression"
          ) {
            context.report({
              messageId: "singleton",
              data: { name: declarator.id.name },
              node: declarator,
            });
          }
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow exported singleton new Service() instances; use Context.Service layers",
    },
    messages: {
      singleton:
        "Do not export singleton `new …()` as `{{name}}`. Model services as Effect Context.Service classes with live layers.",
    },
    schema: [
      {
        type: "object",
        properties: {
          suffix: { type: "string", minLength: 1 },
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
