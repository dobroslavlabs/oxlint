import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noRenderHelperFunctionsInComponents } from "../../../src/rules/react/no-render-helper-functions-in-components";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run(
  "no-render-helper-functions-in-components",
  noRenderHelperFunctionsInComponents,
  {
    valid: [
      {
        code: `function Card() { return <div />; }`,
        filename: "card.tsx",
      },
      {
        code: `const Card = () => <div />;`,
        filename: "card.tsx",
      },
    ],
    invalid: [
      {
        code: `function Card() {\n  function renderBody() { return <div />; }\n  return renderBody();\n}`,
        filename: "card.tsx",
        errors: [{ messageId: "insideComponent" }],
      },
      {
        code: `function renderBody() { return <div />; }`,
        filename: "card.tsx",
        errors: [{ messageId: "nonComponent" }],
      },
    ],
  }
);
