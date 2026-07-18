import { defineRule } from "@oxlint/plugins";
import type { ESTree } from "@oxlint/plugins";

import { unwrapExpression } from "../../utils/ast";
import { isCookieJarMember, programImportsElysia } from "../../utils/elysia";
import { isTestFile, matchesAllow } from "../../utils/path";

export type NoCookieUndefinedCheckOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/** Whether a literal is `null` or `undefined`. */
const isNullishLiteral = (node: ReturnType<typeof unwrapExpression>): boolean =>
  node?.type === "Literal" && (node.value === null || node.value === undefined);

const isUndefinedIdentifier = (
  node: ReturnType<typeof unwrapExpression>
): boolean => node?.type === "Identifier" && node.name === "undefined";

/**
 * Elysia `cookie.name` is a Proxy that is always defined — check
 * `cookie.name.value` instead of treating the jar entry as optional.
 */
export const noCookieUndefinedCheck = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    /** Report when a cookie jar member is used in a nullish check. */
    const reportJar = (node: ESTree.Node | null | undefined) => {
      if (node && isCookieJarMember(node)) {
        context.report({ messageId: "cookieCheck", node });
      }
    };

    return {
      before() {
        const options = context.options as NoCookieUndefinedCheckOptions;
        allow = options[0]?.allow ?? [];
        if (
          !programImportsElysia(context.sourceCode.ast) ||
          isTestFile(context.filename) ||
          matchesAllow(context.filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      UnaryExpression(node) {
        if (node.operator === "!") {
          reportJar(node.argument);
        }
      },
      BinaryExpression(node) {
        if (
          node.operator !== "==" &&
          node.operator !== "===" &&
          node.operator !== "!=" &&
          node.operator !== "!=="
        ) {
          return;
        }
        const left = unwrapExpression(node.left);
        const right = unwrapExpression(node.right);
        let cookieSide: ESTree.Node | null = null;
        if (isCookieJarMember(left)) {
          cookieSide = left;
        } else if (isCookieJarMember(right)) {
          cookieSide = right;
        }
        if (!cookieSide) {
          return;
        }
        const other = cookieSide === left ? right : left;
        if (isNullishLiteral(other) || isUndefinedIdentifier(other)) {
          context.report({ messageId: "cookieCheck", node });
        }
      },
      IfStatement(node) {
        reportJar(node.test);
      },
      ConditionalExpression(node) {
        reportJar(node.test);
      },
      LogicalExpression(node) {
        reportJar(node.left);
      },
    };
  },
  meta: {
    docs: {
      description:
        "Do not treat Elysia cookie jar entries as undefined; check .value instead",
    },
    messages: {
      cookieCheck:
        "Elysia `cookie.<name>` is always defined (Proxy). Check `cookie.<name>.value` instead.",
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
