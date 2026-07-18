import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noJsxModuleConstants } from "../../../src/rules/react/no-jsx-module-constants";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("no-jsx-module-constants", noJsxModuleConstants, {
  valid: [
    {
      code: `export function Icon() { return <span />; }`,
      filename: "icon.tsx",
    },
    {
      code: `const label = "hi";`,
      filename: "icon.tsx",
    },
  ],
  invalid: [
    {
      code: `const icon = <span />;`,
      filename: "icon.tsx",
      errors: [{ messageId: "moduleConst" }],
    },
  ],
});
