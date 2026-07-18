import { defineRule } from "@oxlint/plugins";

import { getStaticPropertyName, unwrapExpression } from "../../utils/ast";
import { getStringLiteralValue, objectHasProperty } from "../../utils/effect";
import { isTestFile, matchesAllow } from "../../utils/path";

export type RequireTaggedErrorMessageOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Require a `message` field on `Schema.TaggedErrorClass` schema objects.
 *
 * Matches Effect’s real form:
 * `Schema.TaggedErrorClass<T>()("Tag", { … })`
 * and the curried form:
 * `Schema.TaggedErrorClass("Tag")({ … })`.
 */
export const requireTaggedErrorMessage = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as RequireTaggedErrorMessageOptions;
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
      CallExpression(node) {
        const { callee } = node;
        if (callee.type !== "CallExpression") {
          return;
        }

        const innerCallee = unwrapExpression(callee.callee);
        const memberName =
          innerCallee?.type === "MemberExpression"
            ? getStaticPropertyName(innerCallee.property)
            : null;
        if (memberName !== "TaggedErrorClass") {
          return;
        }

        // Form A: TaggedErrorClass()("Tag", { schema })
        // Form B: TaggedErrorClass("Tag")({ schema })
        const [tagFromOuter] = node.arguments;
        const [, schemaFromOuter] = node.arguments;
        const tagFromInner = getStringLiteralValue(
          callee.arguments[0] as never
        );
        const [schemaFromInnerStyle] = node.arguments;

        const tagName = schemaFromOuter
          ? getStringLiteralValue(tagFromOuter as never)
          : tagFromInner;
        const schemaObject = schemaFromOuter ?? schemaFromInnerStyle;

        if (!tagName || !schemaObject) {
          return;
        }

        if (objectHasProperty(schemaObject, "message")) {
          return;
        }

        context.report({
          messageId: "missingMessage",
          data: { tag: tagName },
          node: schemaObject,
        });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Require message field on Schema.TaggedErrorClass schema objects",
    },
    messages: {
      missingMessage:
        '`Schema.TaggedErrorClass` for "{{tag}}" should include a `message` field.',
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
