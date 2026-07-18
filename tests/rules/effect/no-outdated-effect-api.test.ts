import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noOutdatedEffectApi } from "../../../src/rules/effect/no-outdated-effect-api";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-outdated-effect-api", noOutdatedEffectApi, {
  valid: [
    { ...ts, code: `Effect.catch(program, () => Effect.void)` },
    { ...ts, code: `Effect.callback((resume) => {})` },
    { ...ts, code: `Effect.foo.catchAll(program, () => Effect.void)` },
    {
      ...ts,
      code: `Effect.catchAll(program, () => Effect.void)`,
      options: [{ apis: {} }],
    },
  ],
  invalid: [
    {
      ...ts,
      code: `Effect.catchAll(program, () => Effect.void)`,
      errors: [
        {
          messageId: "outdated",
          data: { api: "Effect.catchAll", replacement: "Effect.catch" },
        },
      ],
    },
    {
      ...ts,
      code: `Context.Tag()`,
      errors: [
        {
          messageId: "outdated",
          data: {
            api: "Context.Tag",
            replacement: "Context.Service class pattern",
          },
        },
      ],
    },
  ],
});
