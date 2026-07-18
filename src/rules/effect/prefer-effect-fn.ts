import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import {
  getCallName,
  isAtModuleScope,
  unwrapExpression,
} from "../../utils/ast";
import { DEFAULT_EFFECT_BOUNDARY_ALLOW } from "../../utils/effect";
import { isTestFile, matchesAllow } from "../../utils/path";

/** Bindings that are typically one-off programs, not reusable Effect.fn targets. */
const ONE_OFF_BINDING_NAMES = new Set([
  "program",
  "main",
  "app",
  "layer",
  "runtime",
  "live",
]);

export type PreferEffectFnOptions = [
  {
    /**
     * Path substrings that skip the rule.
     * Defaults include common Effect boundaries (routes/cli/runtime/main).
     */
    allow?: string[];
  }?,
];

/** True when the node is a generator function expression or declaration. */
const isGeneratorFunction = (node: ESTree.Node | null | undefined): boolean =>
  (node?.type === "FunctionExpression" ||
    node?.type === "FunctionDeclaration") &&
  Boolean(node.generator);

/**
 * Prefer `Effect.fn("Name")(function* () { … })` over bare
 * `const name = Effect.gen(function* () { … })` at module scope.
 *
 * Skips one-off `program`/`main`/… bindings and boundary files.
 */
export const preferEffectFn = defineRule({
  createOnce(context) {
    let allow: string[] = [...DEFAULT_EFFECT_BOUNDARY_ALLOW];

    return {
      before() {
        const options = context.options as PreferEffectFnOptions;
        allow = options[0]?.allow ?? [...DEFAULT_EFFECT_BOUNDARY_ALLOW];
        if (
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      VariableDeclarator(node) {
        if (!isAtModuleScope(node)) {
          return;
        }
        if (node.id.type !== "Identifier") {
          return;
        }
        if (ONE_OFF_BINDING_NAMES.has(node.id.name)) {
          return;
        }
        const init = unwrapExpression(node.init);
        if (init?.type !== "CallExpression") {
          return;
        }
        if (getCallName(init) !== "Effect.gen") {
          return;
        }
        const [callback] = init.arguments;
        if (!isGeneratorFunction(callback as ESTree.Node | undefined)) {
          return;
        }
        context.report({
          messageId: "preferFn",
          data: { name: node.id.name },
          node,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        'Prefer Effect.fn("Name") over bare Effect.gen assignments at module scope',
    },
    messages: {
      preferFn:
        'Prefer `Effect.fn("{{name}}")(function* () { … })` over bare `Effect.gen` for named effects.',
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
