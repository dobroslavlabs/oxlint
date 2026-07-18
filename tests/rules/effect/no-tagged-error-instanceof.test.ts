import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noTaggedErrorInstanceof } from "../../../src/rules/effect/no-tagged-error-instanceof";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-tagged-error-instanceof", noTaggedErrorInstanceof, {
  valid: [
    { ...ts, code: `if (value instanceof Error) {}` },
    { ...ts, code: `if (value instanceof Map) {}` },
    {
      ...ts,
      code: `if (value instanceof NotFoundError) {}`,
      filename: "file.test.ts",
    },
  ],
  invalid: [
    {
      ...ts,
      code: `if (value instanceof NotFoundError) {}`,
      errors: [
        {
          messageId: "instanceofCheck",
          data: { name: "NotFoundError" },
        },
      ],
    },
    {
      ...ts,
      code: `if (value instanceof AuthFault) {}`,
      options: [{ suffix: "Fault" }],
      errors: [
        {
          messageId: "instanceofCheck",
          data: { name: "AuthFault" },
        },
      ],
    },
  ],
});
