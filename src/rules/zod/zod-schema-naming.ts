import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { getStaticPropertyName, unwrapExpression } from "../../utils/ast";
import { isSchemaName, isTestFile, matchesAllow } from "../../utils/path";

export type ZodSchemaNamingOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** Zod builders that produce a new schema from `z`. */
const ZOD_SCHEMA_BUILDERS = new Set([
  "object",
  "string",
  "number",
  "boolean",
  "bigint",
  "date",
  "symbol",
  "undefined",
  "null",
  "void",
  "any",
  "unknown",
  "never",
  "array",
  "tuple",
  "record",
  "map",
  "set",
  "enum",
  "nativeEnum",
  "literal",
  "union",
  "discriminatedUnion",
  "intersection",
  "promise",
  "function",
  "lazy",
  "instanceof",
  "custom",
  "file",
  "json",
  "email",
  "url",
  "uuid",
  "cuid",
  "cuid2",
  "ulid",
  "nanoid",
  "jwt",
  "base64",
  "base64url",
  "emoji",
  "ipv4",
  "ipv6",
  "cidrv4",
  "cidrv6",
]);

/**
 * True when `init` is a definitional `z.<builder>(...)` call chain
 * (including transforms like `.strict()`), but not `UserSchema.pick()`.
 */
const isZodSchemaBuilderCall = (
  init: ESTree.Expression | null | undefined
): boolean => {
  let current = unwrapExpression(init);

  while (current?.type === "CallExpression") {
    const callee = unwrapExpression(current.callee);
    if (callee?.type !== "MemberExpression") {
      return false;
    }

    const method = getStaticPropertyName(callee.property);
    const object = unwrapExpression(callee.object as ESTree.Expression);

    if (object?.type === "Identifier" && object.name === "z") {
      return Boolean(method && ZOD_SCHEMA_BUILDERS.has(method));
    }

    // Walk through `z.object({}).strict()` style chains.
    if (object?.type === "CallExpression") {
      current = object;
      continue;
    }

    // `UserSchema.pick()` — non-`z` root.
    return false;
  }

  return false;
};

/**
 * Exported Zod schemas must use PascalCase names ending in `Schema`.
 *
 * Only flags definitional `z.<builder>(...)` calls — not transforms like
 * `UserSchema.pick()` or factory helpers ending in `Schema`.
 */
export const zodSchemaNaming = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    /** Report exported schema bindings that violate PascalCase `*Schema` naming. */
    const checkExportName = (
      node: ESTree.Node,
      name: string | null | undefined,
      init: ESTree.Expression | null | undefined
    ) => {
      if (!name || isSchemaName(name) || !init) {
        return;
      }

      if (isZodSchemaBuilderCall(init)) {
        context.report({ messageId: "naming", node });
      }
    };

    return {
      before() {
        const options = context.options as ZodSchemaNamingOptions;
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
          if (declarator.id.type === "Identifier") {
            checkExportName(declarator.id, declarator.id.name, declarator.init);
          }
        }
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require exported Zod schemas to use PascalCase names ending in Schema",
    },
    messages: {
      naming:
        "Exported Zod schemas must use PascalCase names ending in `Schema`.",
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
