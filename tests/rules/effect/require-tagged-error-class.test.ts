import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { requireTaggedErrorClass } from "../../../src/rules/effect/require-tagged-error-class";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("require-tagged-error-class", requireTaggedErrorClass, {
  valid: [
    {
      ...ts,
      code: `class NotFoundError extends Schema.TaggedErrorClass<NotFoundError>()("NotFoundError", { message: Schema.String }) {}`,
    },
    { ...ts, code: `class Thing extends Map {}` },
    { ...ts, code: `class Plain {}` },
  ],
  invalid: [
    {
      ...ts,
      code: `class NotFoundError extends Error {}`,
      errors: [{ messageId: "extendsError", data: { name: "NotFoundError" } }],
    },
    {
      ...ts,
      code: `const E = Schema.TaggedError("Tag")`,
      errors: [{ messageId: "taggedError" }],
    },
  ],
});
