import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noTryCatchInEffectGen } from "../../../src/rules/effect/no-try-catch-in-effect-gen";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-try-catch-in-effect-gen", noTryCatchInEffectGen, {
  valid: [
    {
      ...ts,
      code: `try { doWork() } catch (e) { handle(e) }`,
    },
    {
      ...ts,
      code: `Effect.gen(function* () { yield* Effect.try(() => doWork()) })`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `Effect.gen(function* () { try { doWork() } catch (e) { handle(e) } })`,
      errors: [{ messageId: "tryCatch" }],
    },
    {
      ...ts,
      code: `Effect.fn("x")(function* () { try { doWork() } catch {} })`,
      errors: [{ messageId: "tryCatch" }],
    },
  ],
});
