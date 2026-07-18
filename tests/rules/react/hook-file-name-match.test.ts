import { RuleTester } from "oxlint/plugins-dev";
import { describe, it } from "vitest";

import { hookFileNameMatch } from "../../../src/rules/react/hook-file-name-match";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester();

tester.run("hook-file-name-match", hookFileNameMatch, {
  valid: [
    {
      code: `export function useUserProfile() { return null; }`,
      filename: "use-user-profile.ts",
    },
    {
      code: `export const useUserProfile = () => null;`,
      filename: "use-user-profile.ts",
    },
  ],
  invalid: [
    {
      code: `export function useProfile() { return null; }`,
      filename: "use-user-profile.ts",
      errors: [{ messageId: "mismatch", data: { expected: "useUserProfile" } }],
    },
  ],
});
