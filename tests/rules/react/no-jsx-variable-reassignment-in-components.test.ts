import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noJsxVariableReassignmentInComponents } from "../../../src/rules/react/no-jsx-variable-reassignment-in-components";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run(
  "no-jsx-variable-reassignment-in-components",
  noJsxVariableReassignmentInComponents,
  {
    valid: [
      {
        code: `function Card() { return flag ? <A /> : <B />; }`,
        filename: "card.tsx",
      },
    ],
    invalid: [
      {
        code: `function Card() {\n  let node = null;\n  if (flag) node = <A />;\n  return node;\n}`,
        filename: "card.tsx",
        errors: [{ messageId: "reassign" }],
      },
    ],
  }
);
