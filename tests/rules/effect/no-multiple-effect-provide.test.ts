import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noMultipleEffectProvide } from "../../../src/rules/effect/no-multiple-effect-provide";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-multiple-effect-provide", noMultipleEffectProvide, {
  valid: [
    {
      ...ts,
      code: `pipe(program, Effect.provide(layer))`,
    },
    {
      ...ts,
      code: `program.pipe(Effect.provide(Layer.mergeAll(a, b)))`,
    },
    {
      ...ts,
      code: `pipe(program, Effect.provide(a), Effect.provide(b))`,
      options: [{ max: 2 }],
    },
  ],
  invalid: [
    {
      ...ts,
      code: `pipe(program, Effect.provide(a), Effect.provide(b))`,
      errors: [
        {
          messageId: "multipleProvide",
          data: { count: "2", max: "1" },
        },
      ],
    },
    {
      ...ts,
      code: `program.pipe(Effect.provide(a), Effect.provide(b), Effect.provide(c))`,
      errors: [
        {
          messageId: "multipleProvide",
          data: { count: "3", max: "1" },
        },
      ],
    },
    {
      ...ts,
      code: `program.pipe(Effect.provide(a)).pipe(Effect.provide(b))`,
      errors: [
        {
          messageId: "multipleProvide",
          data: { count: "2", max: "1" },
        },
      ],
    },
  ],
});
