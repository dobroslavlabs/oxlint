import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noRunPromiseInEffectTests } from "../../../src/rules/effect/no-run-promise-in-effect-tests";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const testFile = { filename: "user.test.ts" as const };

tester.run("no-run-promise-in-effect-tests", noRunPromiseInEffectTests, {
  valid: [
    { filename: "user.ts", code: `await Effect.runPromise(program)` },
    { ...testFile, code: `it.effect("works", () => Effect.succeed(1))` },
    {
      ...testFile,
      code: `await Effect.runPromise(program)`,
      options: [{ allow: ["user.test.ts"] }],
    },
  ],
  invalid: [
    {
      ...testFile,
      code: `await Effect.runPromise(program)`,
      errors: [
        { messageId: "runPromiseInTest", data: { name: "Effect.runPromise" } },
      ],
    },
    {
      filename: "user.spec.ts",
      code: `await runtime.runPromise(program)`,
      errors: [
        {
          messageId: "runPromiseInTest",
          data: { name: "runtime.runPromise" },
        },
      ],
    },
  ],
});
