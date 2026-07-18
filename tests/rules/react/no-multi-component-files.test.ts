import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noMultiComponentFiles } from "../../../src/rules/react/no-multi-component-files";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("no-multi-component-files", noMultiComponentFiles, {
  valid: [
    {
      code: `function UserCard() { return null; }\nfunction UserCardImpl() { return null; }`,
      filename: "user-card.tsx",
    },
    {
      code: `function UserCard() {\n  function UserBadge() { return null; }\n  return null;\n}`,
      filename: "user-card.tsx",
    },
    {
      code: `function UserCard() { return null; }\nfunction UserCardProvider() { return null; }`,
      filename: "user-card.tsx",
    },
  ],
  invalid: [
    {
      code: `function UserCard() { return null; }\nfunction UserBadge() { return null; }`,
      filename: "user-card.tsx",
      errors: [{ messageId: "multiple" }],
    },
  ],
});
