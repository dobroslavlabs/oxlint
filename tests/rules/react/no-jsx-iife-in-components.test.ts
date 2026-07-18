import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noJsxIifeInComponents } from "../../../src/rules/react/no-jsx-iife-in-components";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("no-jsx-iife-in-components", noJsxIifeInComponents, {
  valid: [
    {
      code: `function Card() { return flag ? <A /> : <B />; }`,
      filename: "card.tsx",
    },
  ],
  invalid: [
    {
      code: `function Card() {\n  const node = (() => <A />)();\n  return node;\n}`,
      filename: "card.tsx",
      errors: [{ messageId: "iife" }],
    },
  ],
});
