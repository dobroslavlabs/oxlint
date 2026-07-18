import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noBunSleepSyncInAsync } from "../../../src/rules/bun/no-bun-sleep-sync-in-async";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-bun-sleep-sync-in-async", noBunSleepSyncInAsync, {
  valid: [
    { ...ts, code: `Bun.sleepSync(10)` },
    { ...ts, code: `async function f() { await Bun.sleep(10) }` },
    { ...ts, code: `function f() { Bun.sleepSync(10) }` },
  ],
  invalid: [
    {
      ...ts,
      code: `async function f() { Bun.sleepSync(10) }`,
      errors: [{ messageId: "sleepSyncInAsync" }],
    },
    {
      ...ts,
      code: `const f = async () => { Bun.sleepSync(10) }`,
      errors: [{ messageId: "sleepSyncInAsync" }],
    },
    {
      ...ts,
      code: `import { sleepSync } from 'bun'\nasync function f() { sleepSync(10) }`,
      errors: [{ messageId: "sleepSyncInAsync" }],
    },
  ],
});
