import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { preferImportMetaPaths } from "../../../src/rules/bun/prefer-import-meta-paths";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const ts = { filename: "file.ts" as const };

tester.run("prefer-import-meta-paths", preferImportMetaPaths, {
  valid: [
    { ...ts, code: `const dir = import.meta.dir` },
    { ...ts, code: `const path = import.meta.path` },
    { ...ts, code: `const o = { __dirname: true }` },
    { ...ts, code: `const { __dirname: d } = obj` },
    { ...ts, code: `function f(__dirname: string) { return 1 }` },
  ],
  invalid: [
    {
      ...ts,
      code: `const dir = __dirname`,
      errors: [
        {
          messageId: "preferImportMeta",
          data: { name: "__dirname", prefer: "import.meta.dir" },
        },
      ],
    },
    {
      ...ts,
      code: `const file = __filename`,
      errors: [
        {
          messageId: "preferImportMeta",
          data: { name: "__filename", prefer: "import.meta.path" },
        },
      ],
    },
    {
      ...ts,
      // Object literal shorthand is a value reference
      code: `const o = { __dirname }`,
      errors: [
        {
          messageId: "preferImportMeta",
          data: { name: "__dirname", prefer: "import.meta.dir" },
        },
      ],
    },
    {
      ...ts,
      code: `function f(__dirname: string) { return __dirname }`,
      errors: [
        {
          messageId: "preferImportMeta",
          data: { name: "__dirname", prefer: "import.meta.dir" },
        },
      ],
    },
  ],
});
