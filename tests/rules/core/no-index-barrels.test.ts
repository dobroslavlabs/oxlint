import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noIndexBarrels } from "../../../src/rules/core/no-index-barrels";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("no-index-barrels", noIndexBarrels, {
  valid: [
    { code: `export const x = 1;`, filename: "button.ts" },
    {
      code: `export * from "./button";`,
      filename: "src/index.ts",
      options: [{ allow: ["src/index.ts"] }],
    },
  ],
  invalid: [
    {
      code: `export * from "./button";`,
      filename: "components/index.ts",
      errors: [{ messageId: "barrel" }],
    },
  ],
});
