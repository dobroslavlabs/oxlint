import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noRunEffectInsideEffect } from "../../../src/rules/effect/no-run-effect-inside-effect";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-run-effect-inside-effect", noRunEffectInsideEffect, {
  valid: [
    { ...ts, code: `await Effect.runPromise(program)` },
    {
      ...ts,
      code: `Effect.gen(function* () { yield* Effect.succeed(1) })`,
    },
    {
      ...ts,
      code: `Effect.fn("name")(function* () { yield* Effect.succeed(1) })`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `Effect.gen(function* () { yield* Effect.runPromise(Effect.succeed(1)) })`,
      errors: [
        { messageId: "nestedRunner", data: { name: "Effect.runPromise" } },
      ],
    },
    {
      ...ts,
      code: `Effect.fn("x")(function* () { Effect.runSync(Effect.succeed(1)) })`,
      errors: [{ messageId: "nestedRunner", data: { name: "Effect.runSync" } }],
    },
  ],
});
