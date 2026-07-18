import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noRunPromiseInDomain } from "../../../src/rules/effect/no-run-promise-in-domain";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "src/domain/user.ts" as const };

tester.run("no-run-promise-in-domain", noRunPromiseInDomain, {
  valid: [
    { ...ts, code: `const program = Effect.succeed(1)` },
    {
      filename: "src/routes/users.ts",
      code: `await Effect.runPromise(program)`,
    },
    {
      filename: "src/runtime/app.ts",
      code: `await runtime.runPromise(program)`,
    },
    {
      ...ts,
      code: `await Effect.runPromise(program)`,
      options: [{ allow: ["src/domain/"] }],
    },
    {
      filename: "file.test.ts",
      code: `await Effect.runPromise(program)`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `await Effect.runPromise(program)`,
      errors: [
        { messageId: "runPromise", data: { name: "Effect.runPromise" } },
      ],
    },
    {
      ...ts,
      code: `await runtime.runPromiseExit(program)`,
      errors: [
        { messageId: "runPromise", data: { name: "runtime.runPromiseExit" } },
      ],
    },
  ],
});
