import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { requireTaggedErrorMessage } from "../../../src/rules/effect/require-tagged-error-message";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("require-tagged-error-message", requireTaggedErrorMessage, {
  valid: [
    {
      ...ts,
      code: `Schema.TaggedErrorClass()("NotFound", { message: Schema.String })`,
    },
    {
      ...ts,
      code: `Schema.TaggedErrorClass("NotFound")({ message: Schema.String })`,
    },
    {
      ...ts,
      code: `Schema.TaggedErrorClass()("NotFound", { message: Schema.String, id: Schema.String })`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `Schema.TaggedErrorClass()("NotFound", { id: Schema.String })`,
      errors: [{ messageId: "missingMessage", data: { tag: "NotFound" } }],
    },
    {
      ...ts,
      code: `Schema.TaggedErrorClass("NotFound")({ id: Schema.String })`,
      errors: [{ messageId: "missingMessage", data: { tag: "NotFound" } }],
    },
  ],
});
