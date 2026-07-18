import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noEffectWrapperHelpers } from "../../../src/rules/effect/no-effect-wrapper-helpers";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-effect-wrapper-helpers", noEffectWrapperHelpers, {
  valid: [
    { ...ts, code: `function loadUser() { return Effect.succeed(1) }` },
    { ...ts, code: `const fromNullable = 1` },
    { filename: "search-result.ts", code: `export const x = 1` },
  ],
  invalid: [
    {
      ...ts,
      code: `function fromNullable(value) { return value }`,
      errors: [{ messageId: "helper", data: { name: "fromNullable" } }],
    },
    {
      ...ts,
      code: `const unwrapOrThrow = (e) => Effect.runSync(e)`,
      errors: [{ messageId: "helper", data: { name: "unwrapOrThrow" } }],
    },
    {
      filename: "from-nullable.ts",
      code: `export const x = 1`,
      errors: [
        { messageId: "badFilename", data: { basename: "from-nullable" } },
      ],
    },
    {
      filename: "effect-result.ts",
      code: `export const x = 1`,
      errors: [
        { messageId: "badFilename", data: { basename: "effect-result" } },
      ],
    },
  ],
});
