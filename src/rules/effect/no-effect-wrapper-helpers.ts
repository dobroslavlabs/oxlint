import { defineRule } from "@oxlint/plugins";

import {
  basenameWithoutExtension,
  isTestFile,
  matchesAllow,
} from "../../utils/path";

/** Default helper names that paper over Effect instead of composing it. */
export const DEFAULT_FORBIDDEN_WRAPPER_NAMES = [
  "fromNullable",
  "fromResult",
  "toResult",
  "unwrap",
  "unwrapOrThrow",
  "runServerEffect",
  "throwOnEffect",
] as const;

/** Default basename patterns for Effect bridge modules (narrow, not `*-result`). */
export const DEFAULT_WRAPPER_FILE_PATTERNS = [
  "^from-nullable$",
  "^from-result$",
  "^to-result$",
  "^effect-result$",
] as const;

export type NoEffectWrapperHelpersOptions = [
  {
    /** Binding / function names to ban (default: common Effect bridge helpers). */
    names?: string[];
    /**
     * Basename patterns (regex source) that flag the whole file.
     * Defaults to {@link DEFAULT_WRAPPER_FILE_PATTERNS}.
     */
    filePatterns?: string[];
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** Compile user regex sources, skipping invalid patterns. */
const compilePatterns = (sources: readonly string[]): RegExp[] => {
  const patterns: RegExp[] = [];
  for (const source of sources) {
    try {
      patterns.push(new RegExp(source, "u"));
    } catch {
      // Ignore invalid user regexes — same spirit as no-forbidden-imports.
    }
  }
  return patterns;
};

/**
 * Disallow Effect bridge / unwrap helpers that fight the Effect style.
 */
export const noEffectWrapperHelpers = defineRule({
  createOnce(context) {
    let names = new Set<string>(DEFAULT_FORBIDDEN_WRAPPER_NAMES);
    let filePatterns = compilePatterns(DEFAULT_WRAPPER_FILE_PATTERNS);
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoEffectWrapperHelpersOptions;
        names = new Set(options[0]?.names ?? DEFAULT_FORBIDDEN_WRAPPER_NAMES);
        filePatterns = compilePatterns(
          options[0]?.filePatterns ?? DEFAULT_WRAPPER_FILE_PATTERNS
        );
        allow = options[0]?.allow ?? [];

        if (
          (names.size === 0 && filePatterns.length === 0) ||
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      Program(node) {
        if (filePatterns.length === 0) {
          return;
        }
        const basename = basenameWithoutExtension(context.filename);
        if (filePatterns.some((pattern) => pattern.test(basename))) {
          context.report({
            messageId: "badFilename",
            data: { basename },
            node,
          });
        }
      },
      FunctionDeclaration(node) {
        const name = node.id?.name;
        if (!name || !names.has(name)) {
          return;
        }
        context.report({
          messageId: "helper",
          data: { name },
          node: node.id ?? node,
        });
      },
      VariableDeclarator(node) {
        if (node.id.type !== "Identifier" || !names.has(node.id.name)) {
          return;
        }
        if (
          node.init?.type !== "ArrowFunctionExpression" &&
          node.init?.type !== "FunctionExpression"
        ) {
          return;
        }
        context.report({
          messageId: "helper",
          data: { name: node.id.name },
          node: node.id,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow Effect unwrap / fromResult / fromNullable bridge helpers",
    },
    messages: {
      helper:
        "Do not add Effect bridge helper `{{name}}`. Prefer Effect.fail, yield* tagged errors, or Effect APIs inline.",
      badFilename:
        "Do not use Effect bridge filename `{{basename}}`. Prefer domain modules that return Effect directly.",
    },
    schema: [
      {
        type: "object",
        properties: {
          names: {
            type: "array",
            items: { type: "string", minLength: 1 },
            uniqueItems: true,
          },
          filePatterns: {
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
