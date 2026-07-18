import { defineRule } from "@oxlint/plugins";

import {
  getStaticPropertyName,
  isDirectMemberAccess,
  unwrapExpression,
} from "../../utils/ast";
import { isTestFile, matchesAllow } from "../../utils/path";

/**
 * Curated Effect v3 / renamed APIs that should not appear in Effect v4 code.
 * Prefer `@effect/language-service` `outdatedApi` for the full catalog.
 *
 * `Schema.TaggedError` is handled by `require-tagged-error-class` to avoid
 * duplicate diagnostics.
 */
export const DEFAULT_OUTDATED_EFFECT_APIS: Readonly<Record<string, string>> = {
  "Effect.catchAll": "Effect.catch",
  "Effect.catchAllCause": "Effect.catchCause",
  "Effect.catchSome": "Effect.catchIf",
  "Effect.async": "Effect.callback",
  "Effect.Service": "Context.Service class pattern",
  "Effect.Tag": "Context.Service class pattern",
  "Effect.runtime": "ManagedRuntime / Effect.runPromiseWith",
  "Effect.bindAll": "Effect.gen",
  "Context.Tag": "Context.Service class pattern",
};

export type NoOutdatedEffectApiOptions = [
  {
    /**
     * Map of banned `Module.member` → suggested replacement.
     * Defaults to {@link DEFAULT_OUTDATED_EFFECT_APIS}.
     */
    apis?: Record<string, string>;
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Ban a curated set of Effect v3 / renamed APIs (AST name-based).
 */
export const noOutdatedEffectApi = defineRule({
  createOnce(context) {
    let apis = new Map(Object.entries(DEFAULT_OUTDATED_EFFECT_APIS));
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoOutdatedEffectApiOptions;
        allow = options[0]?.allow ?? [];
        apis = new Map(
          Object.entries(options[0]?.apis ?? DEFAULT_OUTDATED_EFFECT_APIS)
        );

        if (
          apis.size === 0 ||
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      MemberExpression(node) {
        // Only flag direct `Module.member` — not `Module.foo.member`.
        if (!isDirectMemberAccess(node)) {
          return;
        }
        const object = unwrapExpression(node.object as never);
        const root = object?.type === "Identifier" ? object.name : null;
        const property = getStaticPropertyName(node.property);
        if (!root || !property) {
          return;
        }
        const key = `${root}.${property}`;
        const replacement = apis.get(key);
        if (!replacement) {
          return;
        }
        context.report({
          messageId: "outdated",
          data: { api: key, replacement },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow curated Effect v3 / renamed APIs; prefer Effect v4 equivalents",
    },
    messages: {
      outdated:
        "`{{api}}` is outdated on Effect v4. Use `{{replacement}}` instead.",
    },
    schema: [
      {
        type: "object",
        properties: {
          apis: {
            type: "object",
            additionalProperties: { type: "string" },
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
    type: "problem",
  },
});
