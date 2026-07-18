import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noIndexImports } from "../../../src/rules/core/no-index-imports";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("no-index-imports", noIndexImports, {
  valid: [
    { code: `import { Button } from "./button";` },
    { code: `import { x } from "./utils/index";`, filename: "foo.test.ts" },
  ],
  invalid: [
    {
      code: `import { Button } from "./components/index";`,
      errors: [{ messageId: "indexImport" }],
    },
    {
      code: `import { Button } from "./components/index.ts";`,
      errors: [{ messageId: "indexImport" }],
    },
  ],
});
