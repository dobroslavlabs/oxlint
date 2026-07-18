import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noPureReExportFiles } from "../../../src/rules/core/no-pure-re-export-files";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("no-pure-re-export-files", noPureReExportFiles, {
  valid: [
    { code: `export const x = 1;`, filename: "button.ts" },
    { code: `export * from "./button";`, filename: "index.ts" },
    {
      code: `"use client";\nexport const x = 1;`,
      filename: "client.ts",
    },
  ],
  invalid: [
    {
      code: `export * from "./button";`,
      filename: "reexport.ts",
      errors: [{ messageId: "reexport" }],
    },
    {
      code: `"use client";\nexport { Button } from "./button";`,
      filename: "reexport.ts",
      errors: [{ messageId: "reexport" }],
    },
  ],
});
