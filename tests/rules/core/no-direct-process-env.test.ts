import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noDirectProcessEnv } from "../../../src/rules/core/no-direct-process-env";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("no-direct-process-env", noDirectProcessEnv, {
  valid: [
    { code: `const env = process.env.NODE_ENV;` },
    { code: `const env = process.env.VITEST;` },
    { code: `const env = process.env.SECRET;`, filename: "foo.test.ts" },
    {
      code: `const env = process.env.SECRET;`,
      options: [{ allowKeys: ["SECRET"] }],
    },
    {
      code: `const env = process.env.SECRET;`,
      options: [{ allow: ["env.ts"] }],
      filename: "src/env.ts",
    },
  ],
  invalid: [
    {
      code: `const env = process.env.SECRET;`,
      errors: [{ messageId: "direct" }],
    },
    {
      code: `const env = process.env;`,
      errors: [{ messageId: "direct" }],
    },
    {
      code: `const env = process.env["SECRET"];`,
      errors: [{ messageId: "direct" }],
    },
  ],
});
