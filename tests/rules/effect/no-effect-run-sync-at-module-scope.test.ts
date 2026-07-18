import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noEffectRunSyncAtModuleScope } from "../../../src/rules/effect/no-effect-run-sync-at-module-scope";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-effect-run-sync-at-module-scope", noEffectRunSyncAtModuleScope, {
  valid: [
    {
      ...ts,
      code: `function boot() { return Effect.runSync(Effect.succeed(1)) }`,
    },
    { ...ts, code: `const program = Effect.succeed(1)` },
  ],
  invalid: [
    {
      ...ts,
      code: `const value = Effect.runSync(Effect.succeed(1))`,
      errors: [
        { messageId: "moduleRunSync", data: { name: "Effect.runSync" } },
      ],
    },
    {
      ...ts,
      code: `const value = runSync(Effect.succeed(1))`,
      errors: [{ messageId: "moduleRunSync", data: { name: "runSync" } }],
    },
    {
      ...ts,
      code: `const value = runtime.runSync(Effect.succeed(1))`,
      errors: [
        { messageId: "moduleRunSync", data: { name: "runtime.runSync" } },
      ],
    },
  ],
});
