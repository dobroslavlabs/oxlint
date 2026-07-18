import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noReactNamespace } from "../../../src/rules/react/no-react-namespace";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();
const tsx = { filename: "file.tsx" as const };

tester.run("no-react-namespace", noReactNamespace, {
  valid: [
    {
      ...tsx,
      code: `import { useState, type MouseEvent } from "react";`,
    },
    {
      ...tsx,
      code: `import { useState } from "react";\nconst [x, setX] = useState(0);`,
    },
  ],
  invalid: [
    {
      ...tsx,
      code: `import * as React from "react";`,
      errors: [{ messageId: "namespaceImport" }],
    },
    {
      ...tsx,
      code: `import React from "react";`,
      errors: [{ messageId: "defaultImport" }],
    },
    {
      ...tsx,
      code: `import * as React from "react";\nconst x = React.useState(0);`,
      errors: [{ messageId: "namespaceImport" }, { messageId: "memberAccess" }],
    },
    {
      filename: "file.ts",
      code: `import * as React from "react";\ntype E = React.MouseEvent;`,
      errors: [{ messageId: "namespaceImport" }, { messageId: "typeAccess" }],
    },
  ],
});
