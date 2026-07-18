import { defineRule } from "@oxlint/plugins";

import {
  isIndexBasename,
  isTestFile,
  matchesAllow,
  slash,
} from "../../utils/path";

export type NoIndexBarrelsOptions = [
  {
    /**
     * Path substrings for allowed index files
     * (e.g. package entrypoints: `"/src/index.ts"`).
     */
    allow?: string[];
  }?,
];

/**
 * Disallow `index.*` barrel files. Prefer importing concrete modules.
 */
export const noIndexBarrels = defineRule({
  createOnce(context) {
    let allow: string[] = [];

    return {
      before() {
        const options = context.options as NoIndexBarrelsOptions;
        allow = options[0]?.allow ?? [];
        const filename = slash(context.filename);

        if (
          isTestFile(filename) ||
          !isIndexBasename(filename) ||
          matchesAllow(filename, allow)
        ) {
          return false;
        }
        // oxlint-disable-next-line unicorn/no-useless-undefined
        return undefined;
      },
      Program(node) {
        context.report({ messageId: "barrel", node });
      },
    };
  },
  meta: {
    docs: {
      description:
        "Disallow index barrel files; import concrete modules instead",
    },
    messages: {
      barrel: "Do not add index barrels. Import concrete modules directly.",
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
