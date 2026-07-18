import { defineRule } from "@oxlint/plugins";

import {
  isJsonStringifyResponseCall,
  isResponseJsonStringify,
} from "../../utils/bun";
import { isTestFile, matchesAllow } from "../../utils/path";

export type PreferResponseJsonOptions = [
  {
    /** Path substrings that skip the rule. */
    allow?: string[];
  }?,
];

/**
 * Prefer `Response.json(value)` over `JSON.stringify` + `end`/`send`/`Response`.
 */
export const preferResponseJson = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as PreferResponseJsonOptions;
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
        if (!isJsonStringifyResponseCall(node)) {
          return;
        }
        context.report({ messageId: "preferResponseJson", node });
      },
      NewExpression(node) {
        if (!isResponseJsonStringify(node)) {
          return;
        }
        context.report({ messageId: "preferResponseJsonNew", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Prefer Response.json() over JSON.stringify with end/send/Response",
    },
    messages: {
      preferResponseJson:
        "Prefer `Response.json(value)` (or framework JSON helpers) over `*.end/send(JSON.stringify(...))`.",
      preferResponseJsonNew:
        "Prefer `Response.json(value)` over `new Response(JSON.stringify(value), …)`.",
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
