import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noForbiddenImports } from "../../../src/rules/core/no-forbidden-imports";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("no-forbidden-imports", noForbiddenImports, {
  valid: [
    // No options → no-op
    { code: `import x from "lucide-react";` },
    {
      code: `import x from "react";`,
      options: [{ paths: [{ name: "lucide-react" }] }],
    },
    {
      code: `import x from "lucide-react";`,
      options: [{ paths: [{ name: "lucide-react" }], allow: ["icons.ts"] }],
      filename: "src/icons.ts",
    },
  ],
  invalid: [
    {
      code: `import { Icon } from "lucide-react";`,
      options: [
        {
          paths: [
            {
              name: "lucide-react",
              message: "Use Hugeicons instead of lucide-react.",
            },
          ],
        },
      ],
      errors: [
        {
          messageId: "custom",
          data: {
            source: "lucide-react",
            message: "Use Hugeicons instead of lucide-react.",
          },
        },
      ],
    },
    {
      code: `import img from "@unpic/react/img";`,
      options: [
        {
          patterns: [
            {
              regex: "^@unpic/react",
              message: "Use the shared Image component.",
            },
          ],
        },
      ],
      errors: [
        {
          messageId: "custom",
          data: {
            source: "@unpic/react/img",
            message: "Use the shared Image component.",
          },
        },
      ],
    },
    {
      code: `import x from "bad-lib";`,
      options: [{ paths: [{ name: "bad-lib" }] }],
      errors: [
        {
          messageId: "forbidden",
          data: { source: "bad-lib", message: "" },
        },
      ],
    },
  ],
});
