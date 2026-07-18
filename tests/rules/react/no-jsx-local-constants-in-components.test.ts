import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noJsxLocalConstantsInComponents } from "../../../src/rules/react/no-jsx-local-constants-in-components";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run(
  "no-jsx-local-constants-in-components",
  noJsxLocalConstantsInComponents,
  {
    valid: [
      {
        code: `function Card() { return flag ? <A /> : <B />; }`,
        filename: "card.tsx",
      },
      {
        code: `function helper() { const x = <span />; return x; }`,
        filename: "card.tsx",
      },
    ],
    invalid: [
      {
        code: `function Card() { const icon = <span />; return icon; }`,
        filename: "card.tsx",
        errors: [{ messageId: "localConst" }],
      },
    ],
  }
);
