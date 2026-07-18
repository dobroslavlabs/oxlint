import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noDomTargetTypeAssertion } from "../../../src/rules/core/no-dom-target-type-assertion";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-dom-target-type-assertion", noDomTargetTypeAssertion, {
  valid: [
    {
      ...ts,
      code: `if (e.target instanceof HTMLElement) { const el = e.target; }`,
    },
    { ...ts, code: `const value = e.target as EventTarget;` },
  ],
  invalid: [
    {
      ...ts,
      code: `const el = e.target as HTMLElement;`,
      errors: [{ messageId: "cast" }],
    },
    {
      ...ts,
      code: `const el = event.target as HTMLInputElement;`,
      errors: [{ messageId: "cast" }],
    },
  ],
});
