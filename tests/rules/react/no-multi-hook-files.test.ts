import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { noMultiHookFiles } from "../../../src/rules/react/no-multi-hook-files";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("no-multi-hook-files", noMultiHookFiles, {
  valid: [
    {
      code: `export function useUserProfile() { return null; }`,
      filename: "use-user-profile.ts",
    },
  ],
  invalid: [
    {
      code: `export function useUserProfile() { return null; }\nexport function useUserSettings() { return null; }`,
      filename: "use-user-profile.ts",
      errors: [{ messageId: "multiple" }],
    },
  ],
});
