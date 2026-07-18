import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferEffectFn } from "../../../src/rules/effect/prefer-effect-fn";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-effect-fn", preferEffectFn, {
  valid: [
    {
      ...ts,
      code: `const loadUser = Effect.fn("loadUser")(function* () { yield* Effect.void })`,
    },
    {
      ...ts,
      code: `const program = Effect.gen(function* () { yield* Effect.void })`,
    },
    {
      ...ts,
      code: `function run() { const local = Effect.gen(function* () { yield* Effect.void }) }`,
    },
    {
      filename: "src/routes/users.ts",
      code: `const loadUser = Effect.gen(function* () { yield* Effect.void })`,
    },
    {
      ...ts,
      code: `const value = Effect.succeed(1)`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `const loadUser = Effect.gen(function* () { yield* Effect.void })`,
      errors: [{ messageId: "preferFn", data: { name: "loadUser" } }],
    },
  ],
});
