import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noGenericErrorInFail } from "../../../src/rules/effect/no-generic-error-in-fail";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-generic-error-in-fail", noGenericErrorInFail, {
  valid: [
    { ...ts, code: `Effect.fail(new NotFoundError());` },
    { ...ts, code: `Result.err(new ValidationError("bad"));` },
    { ...ts, code: `throw new Error("ok at boundary");` },
    {
      ...ts,
      code: `Effect.fail(new Error("x"));`,
      filename: "file.test.ts",
    },
  ],
  invalid: [
    {
      ...ts,
      code: `Effect.fail(new Error("boom"));`,
      errors: [{ messageId: "genericError", data: { method: "Effect.fail" } }],
    },
    {
      ...ts,
      code: `Result.err(new Error("boom"));`,
      errors: [{ messageId: "genericError", data: { method: "Result.err" } }],
    },
    {
      ...ts,
      code: `fail(new Error("boom"));`,
      options: [{ methods: ["fail"] }],
      errors: [{ messageId: "genericError", data: { method: "fail" } }],
    },
  ],
});
