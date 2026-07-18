import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noDoubleTypeAssertion } from "../../../src/rules/core/no-double-type-assertion";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("no-double-type-assertion", noDoubleTypeAssertion, {
  valid: [
    { ...ts, code: `const x = value as string;` },
    { ...ts, code: `const x = value as unknown;` },
    {
      ...ts,
      code: `const x = value as unknown as string;`,
      filename: "foo.test.ts",
    },
    {
      ...ts,
      code: `const x = value as unknown as string;`,
      options: [{ allow: ["file.ts"] }],
    },
  ],
  invalid: [
    {
      ...ts,
      code: `const x = (value as number) as string;`,
      errors: [{ messageId: "double" }],
    },
    {
      ...ts,
      code: `const x = value as unknown as string;`,
      errors: [{ messageId: "unknownBridge" }],
    },
  ],
});
