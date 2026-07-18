import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferReturnYieldStar } from "../../../src/rules/effect/prefer-return-yield-star";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-return-yield-star", preferReturnYieldStar, {
  valid: [
    {
      ...ts,
      code: `Effect.gen(function* () { const x = yield* a; return yield* b })`,
    },
    {
      ...ts,
      code: `Effect.gen(function* () { yield* a; return yield* b })`,
    },
    {
      ...ts,
      code: `Effect.gen(function* () { if (cond) { yield* a } return yield* b })`,
    },
    {
      ...ts,
      code: `Effect.gen(function* () { try { yield* a } catch { return yield* b } })`,
    },
    {
      ...ts,
      code: `function* plain() { yield* a }`,
    },
  ],
  invalid: [
    {
      ...ts,
      code: `Effect.gen(function* () { yield* a })`,
      errors: [{ messageId: "missingReturn" }],
    },
    {
      ...ts,
      code: `Effect.fn("x")(function* () { const y = yield* a; yield* b })`,
      errors: [{ messageId: "missingReturn" }],
    },
    {
      ...ts,
      code: `Effect.fnUntraced(function* () { yield* a })`,
      errors: [{ messageId: "missingReturn" }],
    },
  ],
});
